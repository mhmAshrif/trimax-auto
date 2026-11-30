<?php

namespace Database\Seeders;

use App\Models\Category;
use Illuminate\Database\Seeder;

class ProductCategorySeeder extends Seeder
{
    public function run(): void
    {
        $categories = [
            'Electrical Parts',
            'Shocks & Absorbers',
            'Engine Parts',
            'Brake Parts',
            'Body Parts',
            'Cables',
            'Engine Oil',
        ];

        foreach ($categories as $name) {
            Category::query()->updateOrCreate(
                ['name' => $name],
                [
                    'slug' => str($name)->slug()->toString(),
                    'is_active' => true,
                ],
            );
        }
    }
}
