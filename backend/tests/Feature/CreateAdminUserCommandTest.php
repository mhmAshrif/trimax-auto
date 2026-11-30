<?php

namespace Tests\Feature;

use App\Models\User;
use Illuminate\Console\Command;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Str;
use Tests\TestCase;

class CreateAdminUserCommandTest extends TestCase
{
    use RefreshDatabase;

    public function test_command_creates_an_admin_with_a_hashed_password_without_printing_it(): void
    {
        $email = 'first-admin@example.test';
        $password = Str::random(24);

        $this->artisan('admin:create')
            ->expectsQuestion('Admin email', $email)
            ->expectsQuestion('Admin name', 'First Admin')
            ->expectsQuestion('Admin password', $password)
            ->expectsQuestion('Confirm admin password', $password)
            ->doesntExpectOutputToContain($password)
            ->expectsOutputToContain('Admin account created successfully.')
            ->assertExitCode(Command::SUCCESS);

        $admin = User::query()->where('email', $email)->firstOrFail();

        $this->assertTrue($admin->is_admin);
        $this->assertNotSame($password, $admin->password);
        $this->assertTrue(Hash::check($password, $admin->password));
    }

    public function test_command_refuses_to_create_a_duplicate_admin_account(): void
    {
        $admin = User::factory()->create(['email' => 'existing-admin@example.test']);
        $admin->forceFill(['is_admin' => true])->save();

        $this->artisan('admin:create')
            ->expectsQuestion('Admin email', $admin->email)
            ->expectsOutputToContain('An admin account with this email already exists.')
            ->assertExitCode(Command::FAILURE);

        $this->assertDatabaseCount('users', 1);
    }

    public function test_command_requires_confirmation_before_promoting_an_existing_user(): void
    {
        $user = User::factory()->create([
            'name' => 'Existing User',
            'email' => 'existing-user@example.test',
        ]);
        $password = $user->password;

        $this->artisan('admin:create')
            ->expectsQuestion('Admin email', $user->email)
            ->expectsConfirmation(
                "An account with email {$user->email} already exists. Promote it to admin?",
                'no',
            )
            ->expectsOutputToContain('No changes made.')
            ->assertExitCode(Command::SUCCESS);

        $this->assertFalse($user->fresh()->is_admin);
        $this->assertSame($password, $user->fresh()->password);
    }

    public function test_command_promotes_an_existing_user_only_after_confirmation(): void
    {
        $user = User::factory()->create([
            'name' => 'Existing User',
            'email' => 'existing-user@example.test',
        ]);
        $password = $user->password;

        $this->artisan('admin:create')
            ->expectsQuestion('Admin email', $user->email)
            ->expectsConfirmation(
                "An account with email {$user->email} already exists. Promote it to admin?",
                'yes',
            )
            ->expectsOutputToContain('Existing user promoted to admin.')
            ->assertExitCode(Command::SUCCESS);

        $promotedUser = $user->fresh();
        $this->assertTrue($promotedUser->is_admin);
        $this->assertSame('Existing User', $promotedUser->name);
        $this->assertSame($password, $promotedUser->password);
    }

    public function test_command_rejects_mismatched_or_short_passwords_without_creating_a_user(): void
    {
        $password = Str::random(24);

        $this->artisan('admin:create')
            ->expectsQuestion('Admin email', 'short-password@example.test')
            ->expectsQuestion('Admin name', 'Short Password')
            ->expectsQuestion('Admin password', 'short')
            ->expectsQuestion('Confirm admin password', 'short')
            ->expectsOutputToContain('The admin password must be at least 12 characters.')
            ->assertExitCode(Command::FAILURE);

        $this->artisan('admin:create')
            ->expectsQuestion('Admin email', 'mismatched-password@example.test')
            ->expectsQuestion('Admin name', 'Mismatched Password')
            ->expectsQuestion('Admin password', $password)
            ->expectsQuestion('Confirm admin password', $password.'x')
            ->expectsOutputToContain('The password confirmation does not match.')
            ->assertExitCode(Command::FAILURE);

        $this->assertDatabaseCount('users', 0);
    }
}
