<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        $brandsHaveDuplicateNames = DB::table('brands')
            ->select('name')
            ->groupBy('name')
            ->havingRaw('COUNT(*) > 1')
            ->exists();
        $categoriesHaveDuplicateNames = DB::table('categories')
            ->select('name')
            ->groupBy('name')
            ->havingRaw('COUNT(*) > 1')
            ->exists();

        if ($brandsHaveDuplicateNames || $categoriesHaveDuplicateNames) {
            throw new RuntimeException(
                'Cannot add unique brand and category name constraints while duplicate names exist.',
            );
        }

        Schema::table('brands', function (Blueprint $table): void {
            $table->unique('name', 'brands_name_unique');
        });

        Schema::table('categories', function (Blueprint $table): void {
            $table->unique('name', 'categories_name_unique');
        });
    }

    public function down(): void
    {
        Schema::table('brands', function (Blueprint $table): void {
            $table->dropUnique('brands_name_unique');
        });

        Schema::table('categories', function (Blueprint $table): void {
            $table->dropUnique('categories_name_unique');
        });
    }
};
