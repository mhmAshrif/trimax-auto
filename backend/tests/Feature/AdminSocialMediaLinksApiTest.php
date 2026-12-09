<?php

namespace Tests\Feature;

use App\Models\SocialMediaLink;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class AdminSocialMediaLinksApiTest extends TestCase
{
    use RefreshDatabase;

    public function test_admin_can_create_read_update_and_delete_social_media_links(): void
    {
        $token = $this->createAdminToken();

        $this->withToken($token)
            ->postJson('/api/v1/admin/social-links', [
                'platform' => 'instagram',
                'url' => 'https://www.instagram.com/trimaxauto/',
            ])
            ->assertCreated()
            ->assertJsonPath('data.platform', 'instagram')
            ->assertJsonPath('data.url', 'https://www.instagram.com/trimaxauto/');

        $link = SocialMediaLink::query()->firstOrFail();

        $this->withToken($token)
            ->getJson('/api/v1/admin/social-links')
            ->assertOk()
            ->assertJsonCount(1, 'data')
            ->assertJsonPath('data.0.id', $link->id);

        $this->withToken($token)
            ->getJson('/api/v1/admin/social-links/'.$link->id)
            ->assertOk()
            ->assertJsonPath('data.platform', 'instagram');

        $this->withToken($token)
            ->patchJson('/api/v1/admin/social-links/'.$link->id, [
                'url' => 'https://instagram.com/trimax-auto/',
            ])
            ->assertOk()
            ->assertJsonPath('data.url', 'https://instagram.com/trimax-auto/');

        $this->getJson('/api/v1/social-links')
            ->assertOk()
            ->assertJsonCount(1, 'data')
            ->assertJsonPath('data.0.url', 'https://instagram.com/trimax-auto/');

        $this->withToken($token)
            ->deleteJson('/api/v1/admin/social-links/'.$link->id)
            ->assertNoContent();

        $this->assertDatabaseMissing('social_media_links', ['id' => $link->id]);
        $this->getJson('/api/v1/social-links')->assertOk()->assertJsonCount(0, 'data');
    }

    public function test_social_links_validate_platform_url_and_unique_platform(): void
    {
        $token = $this->createAdminToken();

        $this->withToken($token)
            ->postJson('/api/v1/admin/social-links', [
                'platform' => 'x',
                'url' => 'javascript:alert(1)',
            ])
            ->assertUnprocessable()
            ->assertJsonValidationErrors(['platform', 'url']);

        SocialMediaLink::query()->create([
            'platform' => 'facebook',
            'url' => 'https://facebook.com/trimaxauto',
        ]);

        $this->withToken($token)
            ->postJson('/api/v1/admin/social-links', [
                'platform' => 'facebook',
                'url' => 'https://facebook.com/another-page',
            ])
            ->assertUnprocessable()
            ->assertJsonValidationErrors('platform');

        $link = SocialMediaLink::query()->firstOrFail();
        $this->withToken($token)
            ->patchJson('/api/v1/admin/social-links/'.$link->id, [])
            ->assertUnprocessable()
            ->assertJsonValidationErrors('url');
    }

    public function test_admin_social_link_routes_require_an_admin_token(): void
    {
        $link = SocialMediaLink::query()->create([
            'platform' => 'tiktok',
            'url' => 'https://www.tiktok.com/@trimaxauto',
        ]);

        $this->getJson('/api/v1/admin/social-links')->assertUnauthorized();
        $this->postJson('/api/v1/admin/social-links', [])->assertUnauthorized();
        $this->getJson('/api/v1/admin/social-links/'.$link->id)->assertUnauthorized();
        $this->patchJson('/api/v1/admin/social-links/'.$link->id, [])->assertUnauthorized();
        $this->deleteJson('/api/v1/admin/social-links/'.$link->id)->assertUnauthorized();

        $user = User::factory()->create();
        $token = $user->createToken('test-token', ['admin'])->plainTextToken;
        $this->withToken($token)->getJson('/api/v1/admin/social-links')->assertForbidden();
    }

    private function createAdminToken(): string
    {
        $admin = User::factory()->create();
        $admin->forceFill(['is_admin' => true])->save();

        return $admin->createToken('test-admin', ['admin'])->plainTextToken;
    }
}
