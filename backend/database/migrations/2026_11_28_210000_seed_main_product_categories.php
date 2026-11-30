<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Support\Facades\DB;

return new class extends Migration
{
    public function up(): void
    {
        $categories = [
            ['name' => 'Electrical Parts', 'slug' => 'electrical-parts'],
            ['name' => 'Shocks & Absorbers', 'slug' => 'shocks-absorbers'],
            ['name' => 'Engine Parts', 'slug' => 'engine-parts'],
            ['name' => 'Brake Parts', 'slug' => 'brake-parts'],
            ['name' => 'Body Parts', 'slug' => 'body-parts'],
            ['name' => 'Cables', 'slug' => 'cables'],
            ['name' => 'Engine Oil', 'slug' => 'engine-oil'],
        ];

        foreach ($categories as $category) {
            $existing = DB::table('categories')->where('slug', $category['slug'])->first();

            if (!$existing) {
                DB::table('categories')->insert([
                    'name' => $category['name'],
                    'slug' => $category['slug'],
                    'description' => null,
                    'is_active' => true,
                    'created_at' => now(),
                    'updated_at' => now(),
                ]);
            }
        }
    }

    public function down(): void
    {
        // Category data should remain available; this migration is a one-time catalogue seed.
    }
};
