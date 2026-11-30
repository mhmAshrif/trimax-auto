<?php

namespace App\Console\Commands;

use App\Models\User;
use Illuminate\Console\Command;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Validator;
use Illuminate\Validation\Rule;

class CreateAdminUser extends Command
{
    protected $signature = 'admin:create';

    protected $description = 'Create an admin account or promote an existing user';

    public function handle(): int
    {
        $email = strtolower(trim((string) $this->ask('Admin email')));
        $emailValidator = Validator::make(['email' => $email], [
            'email' => ['required', 'string', 'email:rfc', 'max:255'],
        ]);

        if ($emailValidator->fails()) {
            $this->error($emailValidator->errors()->first('email'));

            return self::FAILURE;
        }

        $existingUser = User::query()
            ->whereRaw('LOWER(email) = ?', [$email])
            ->first();

        if ($existingUser) {
            if ($existingUser->is_admin) {
                $this->error('An admin account with this email already exists.');

                return self::FAILURE;
            }

            if (! $this->confirm("An account with email {$email} already exists. Promote it to admin?")) {
                $this->info('No changes made.');

                return self::SUCCESS;
            }

            $existingUser->forceFill(['is_admin' => true])->save();
            $this->info('Existing user promoted to admin.');

            return self::SUCCESS;
        }

        $name = trim((string) $this->ask('Admin name'));
        $validator = Validator::make(['name' => $name, 'email' => $email], [
            'name' => ['required', 'string', 'max:255'],
            'email' => ['required', 'string', 'email:rfc', 'max:255', Rule::unique('users', 'email')],
        ]);

        if ($validator->fails()) {
            $this->error($validator->errors()->first());

            return self::FAILURE;
        }

        $password = $this->secret('Admin password');
        $passwordConfirmation = $this->secret('Confirm admin password');

        if (mb_strlen($password) < 12) {
            $this->error('The admin password must be at least 12 characters.');

            return self::FAILURE;
        }

        if (! hash_equals($password, $passwordConfirmation)) {
            $this->error('The password confirmation does not match.');

            return self::FAILURE;
        }

        $user = new User;
        $user->forceFill([
            'name' => $name,
            'email' => $email,
            'password' => Hash::make($password),
            'is_admin' => true,
        ])->save();

        $this->info('Admin account created successfully.');

        return self::SUCCESS;
    }
}
