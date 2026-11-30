<?php

namespace Tests\Feature;

use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Hash;
use Tests\TestCase;

class AdminAuthenticationApiTest extends TestCase
{
    use RefreshDatabase;

    public function test_admin_can_log_in_and_receives_a_limited_lifetime_token(): void
    {
        $password = 'Secure-test-password-123!';
        $admin = $this->createAdmin($password);

        $response = $this->postJson('/api/v1/admin/login', [
            'email' => $admin->email,
            'password' => $password,
        ]);

        $response
            ->assertOk()
            ->assertJsonStructure([
                'token',
                'token_type',
                'expires_at',
                'user' => ['id', 'name', 'email', 'role'],
            ])
            ->assertJsonPath('token_type', 'Bearer')
            ->assertJsonPath('user.role', 'admin')
            ->assertJsonMissingPath('user.password');

        $token = $response->json('token');
        $this->assertIsString($token);
        $this->assertNotSame($password, $admin->fresh()->password);
        $this->assertTrue(Hash::check($password, $admin->fresh()->password));
        $this->assertDatabaseHas('personal_access_tokens', [
            'tokenable_id' => $admin->id,
            'name' => 'admin-api',
            'abilities' => '["admin"]',
        ]);
    }

    public function test_non_admin_and_invalid_credentials_cannot_log_in(): void
    {
        $password = 'Secure-test-password-123!';
        $user = User::factory()->create(['password' => $password]);

        $this->postJson('/api/v1/admin/login', [
            'email' => $user->email,
            'password' => $password,
        ])
            ->assertUnauthorized()
            ->assertJsonPath('message', 'Invalid credentials.');

        $this->postJson('/api/v1/admin/login', [
            'email' => $user->email,
            'password' => 'wrong-password',
        ])
            ->assertUnauthorized()
            ->assertJsonPath('message', 'Invalid credentials.');

        $this->assertDatabaseCount('personal_access_tokens', 0);
    }

    public function test_login_validates_email_and_password(): void
    {
        $this->postJson('/api/v1/admin/login', [])
            ->assertUnprocessable()
            ->assertJsonValidationErrors(['email', 'password']);

        $this->postJson('/api/v1/admin/login', [
            'email' => 'not-an-email',
            'password' => ['not-a-string'],
        ])
            ->assertUnprocessable()
            ->assertJsonValidationErrors(['email', 'password']);
    }

    public function test_admin_can_log_out_and_revoke_the_current_token(): void
    {
        $admin = $this->createAdmin();
        $token = $admin->createToken('admin-api', ['admin'], now()->addHours(8));
        $tokenId = $token->accessToken->id;

        $this->withToken($token->plainTextToken)
            ->postJson('/api/v1/admin/logout')
            ->assertOk()
            ->assertJsonPath('message', 'Logged out successfully.');

        $this->assertDatabaseMissing('personal_access_tokens', ['id' => $tokenId]);

        $this->app['auth']->forgetGuards();
        $this->postJson('/api/v1/admin/logout')->assertUnauthorized();
    }

    public function test_admin_routes_require_authentication_and_admin_authorization(): void
    {
        $this->postJson('/api/v1/admin/logout')->assertUnauthorized();

        $user = User::factory()->create();
        $token = $user->createToken('test-token', ['admin'])->plainTextToken;

        $this->withToken($token)
            ->postJson('/api/v1/admin/logout')
            ->assertForbidden();

        $this->assertDatabaseCount('personal_access_tokens', 1);
    }

    public function test_expired_admin_tokens_cannot_access_protected_routes(): void
    {
        $admin = $this->createAdmin();
        $token = $admin->createToken('expired-token', ['admin'], now()->subMinute());

        $this->withToken($token->plainTextToken)
            ->getJson('/api/v1/admin/products')
            ->assertUnauthorized();
    }

    public function test_admin_login_is_rate_limited(): void
    {
        for ($attempt = 0; $attempt < 5; $attempt++) {
            $this->postJson('/api/v1/admin/login', [
                'email' => 'unknown@example.test',
                'password' => 'incorrect-password',
            ])->assertUnauthorized();
        }

        $this->postJson('/api/v1/admin/login', [
            'email' => 'unknown@example.test',
            'password' => 'incorrect-password',
        ])->assertTooManyRequests();
    }

    public function test_admin_registration_is_not_publicly_available(): void
    {
        $this->postJson('/api/v1/admin/register', [
            'name' => 'New Admin',
            'email' => 'new-admin@example.com',
            'password' => 'Secure-test-password-123!',
        ])->assertNotFound();

        $this->assertDatabaseCount('users', 0);
    }

    private function createAdmin(string $password = 'Secure-test-password-123!'): User
    {
        $admin = User::factory()->create(['password' => $password]);
        $admin->forceFill(['is_admin' => true])->save();

        return $admin->refresh();
    }
}
