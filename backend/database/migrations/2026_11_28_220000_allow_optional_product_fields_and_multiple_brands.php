<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('products', function (Blueprint $table) {
            $table->foreignId('brand_id')->nullable()->change();
            $table->foreignId('category_id')->nullable()->change();
        });

        Schema::create('brand_product', function (Blueprint $table) {
            $table->foreignId('brand_id')->constrained()->cascadeOnDelete();
            $table->foreignId('product_id')->constrained()->cascadeOnDelete();
            $table->primary(['brand_id', 'product_id']);
        });

        DB::table('products')
            ->whereNotNull('brand_id')
            ->orderBy('id')
            ->chunkById(500, function ($products): void {
                $pivotRows = $products->map(fn (object $product): array => [
                    'brand_id' => $product->brand_id,
                    'product_id' => $product->id,
                ])->all();

                DB::table('brand_product')->insertOrIgnore($pivotRows);
            });
    }

    public function down(): void
    {
        Schema::dropIfExists('brand_product');
        // Keep nullable foreign keys because products may now be saved without brands or categories.
    }
};
