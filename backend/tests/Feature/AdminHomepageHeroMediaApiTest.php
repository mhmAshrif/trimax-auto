<?php

namespace Tests\Feature;

use App\Models\HomepageHeroMedia;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;
use Tests\TestCase;

class AdminHomepageHeroMediaApiTest extends TestCase
{
    use RefreshDatabase;

    public function test_admin_can_create_update_read_and_delete_the_homepage_hero_media(): void
    {
        Storage::fake('public');
        $token = $this->createAdminToken();

        $emptyMediaResponse = $this->getJson('/api/v1/homepage-hero-media')
            ->assertOk()
            ->assertJsonPath('data', null);
        $this->assertStringContainsString(
            'no-store',
            $emptyMediaResponse->headers->get('Cache-Control') ?? '',
        );

        $created = $this->withToken($token)
            ->post('/api/v1/admin/homepage-hero-media', [
                'media' => UploadedFile::fake()->image('hero.jpg'),
                'alt_text' => 'Original hero image',
            ], ['Accept' => 'application/json'])
            ->assertCreated()
            ->assertJsonPath('data.alt_text', 'Original hero image');
        $created->assertJsonPath('data.media_type', 'image/jpeg');

        $mediaId = $created->json('data.id');
        $oldPath = $created->json('data.path');
        $this->assertTrue(Storage::disk('public')->exists($oldPath));

        $publicMediaResponse = $this->getJson('/api/v1/homepage-hero-media')
            ->assertOk()
            ->assertJsonPath('data.id', $mediaId)
            ->assertJsonPath('data.alt_text', 'Original hero image');
        $this->assertStringContainsString(
            'no-store',
            $publicMediaResponse->headers->get('Cache-Control') ?? '',
        );

        $this->withToken($token)
            ->post('/api/v1/admin/homepage-hero-media/'.$mediaId, [
                '_method' => 'PATCH',
                'media' => UploadedFile::fake()->image('replacement.webp'),
                'alt_text' => 'Replacement hero image',
            ], ['Accept' => 'application/json'])
            ->assertOk()
            ->assertJsonPath('data.id', $mediaId)
            ->assertJsonPath('data.alt_text', 'Replacement hero image');

        $updatedPath = HomepageHeroMedia::query()->findOrFail($mediaId)->path;
        $this->assertFalse(Storage::disk('public')->exists($oldPath));
        $this->assertTrue(Storage::disk('public')->exists($updatedPath));

        $refreshedMediaResponse = $this->getJson('/api/v1/homepage-hero-media')
            ->assertOk()
            ->assertJsonPath('data.path', $updatedPath)
            ->assertJsonPath('data.alt_text', 'Replacement hero image');
        $this->assertStringContainsString(
            'no-store',
            $refreshedMediaResponse->headers->get('Cache-Control') ?? '',
        );

        $this->withToken($token)
            ->patchJson('/api/v1/admin/homepage-hero-media/'.$mediaId, [
                'alt_text' => 'Updated description',
            ])
            ->assertOk()
            ->assertJsonPath('data.alt_text', 'Updated description');

        $this->withToken($token)
            ->deleteJson('/api/v1/admin/homepage-hero-media/'.$mediaId)
            ->assertNoContent();

        $this->assertFalse(Storage::disk('public')->exists($updatedPath));
        $this->assertDatabaseMissing('homepage_hero_media', ['id' => $mediaId]);
        $this->getJson('/api/v1/homepage-hero-media')
            ->assertOk()
            ->assertJsonPath('data', null);
    }

    public function test_only_one_homepage_hero_image_can_be_created(): void
    {
        Storage::fake('public');
        HomepageHeroMedia::query()->create([
            'slot' => 'homepage_hero',
            'path' => 'homepage/hero/current.jpg',
        ]);

        $this->withToken($this->createAdminToken())
            ->post('/api/v1/admin/homepage-hero-media', [
                'media' => UploadedFile::fake()->image('another.jpg'),
            ], ['Accept' => 'application/json'])
            ->assertConflict();

        $this->assertDatabaseCount('homepage_hero_media', 1);
        $this->assertSame([], Storage::disk('public')->allFiles());
    }

    public function test_homepage_hero_upload_validates_media_type_and_size(): void
    {
        Storage::fake('public');

        $this->withToken($this->createAdminToken())
            ->post('/api/v1/admin/homepage-hero-media', [
                'media' => UploadedFile::fake()->create('notes.txt', 10, 'text/plain'),
            ], ['Accept' => 'application/json'])
            ->assertUnprocessable()
            ->assertJsonValidationErrors('media');

        $this->withToken($this->createAdminToken())
            ->post('/api/v1/admin/homepage-hero-media', [
                'media' => UploadedFile::fake()->image('oversized.jpg')->size(51201),
            ], ['Accept' => 'application/json'])
            ->assertUnprocessable()
            ->assertJsonValidationErrors('media');

        $this->assertDatabaseCount('homepage_hero_media', 0);
        $this->assertSame([], Storage::disk('public')->allFiles());
    }

    public function test_admin_can_upload_a_video_as_homepage_hero_media(): void
    {
        Storage::fake('public');
        $tempPath = tempnam(sys_get_temp_dir(), 'homepage-hero-video-');
        $this->assertNotFalse($tempPath);
        $mp4Header = pack('N', 24).'ftyp'.'isom'.pack('N', 0).'isomiso2';
        file_put_contents($tempPath, $mp4Header);

        try {
            $video = new UploadedFile(
                $tempPath,
                'hero.mp4',
                'video/mp4',
                UPLOAD_ERR_OK,
                true,
            );
            $response = $this->withToken($this->createAdminToken())
                ->post('/api/v1/admin/homepage-hero-media', [
                    'media' => $video,
                    'alt_text' => 'Homepage hero video',
                ], ['Accept' => 'application/json'])
                ->assertCreated()
                ->assertJsonPath('data.media_type', 'video/mp4')
                ->assertJsonPath('data.alt_text', 'Homepage hero video');

            $this->assertTrue(Storage::disk('public')->exists($response->json('data.path')));
        } finally {
            unlink($tempPath);
        }
    }

    public function test_admin_hero_media_routes_require_an_admin_token(): void
    {
        $media = HomepageHeroMedia::query()->create([
            'slot' => 'homepage_hero',
            'path' => 'homepage/hero/current.jpg',
        ]);
        $routes = [
            ['GET', '/api/v1/admin/homepage-hero-media'],
            ['POST', '/api/v1/admin/homepage-hero-media'],
            ['GET', '/api/v1/admin/homepage-hero-media/'.$media->id],
            ['PATCH', '/api/v1/admin/homepage-hero-media/'.$media->id],
            ['DELETE', '/api/v1/admin/homepage-hero-media/'.$media->id],
        ];

        foreach ($routes as [$method, $uri]) {
            $this->json($method, $uri)->assertUnauthorized();
        }

        $user = User::factory()->create();
        $token = $user->createToken('test-token', ['admin'])->plainTextToken;
        foreach ($routes as [$method, $uri]) {
            $this->json($method, $uri, [], [
                'Authorization' => 'Bearer '.$token,
            ])->assertForbidden();
        }
    }

    private function createAdminToken(): string
    {
        $admin = User::factory()->create();
        $admin->forceFill(['is_admin' => true])->save();

        return $admin->createToken('test-admin', ['admin'])->plainTextToken;
    }
}
