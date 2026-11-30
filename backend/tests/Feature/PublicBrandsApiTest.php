<?php

namespace Tests\Feature;

use App\Models\Brand;
use App\Models\Category;
use App\Models\Product;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class PublicBrandsApiTest extends TestCase
{
    use RefreshDatabase;

    public function test_brands_endpoint_returns_only_active_brands(): void
    {
        Brand::query()->create([
            'name' => 'Active Brand',
            'slug' => 'active-brand',
            'is_active' => true,
        ]);
        Brand::query()->create([
            'name' => 'Inactive Brand',
            'slug' => 'inactive-brand',
            'is_active' => false,
        ]);

        $this->getJson('/api/v1/brands')
            ->assertOk()
            ->assertJsonCount(1, 'data')
            ->assertJsonPath('data.0.slug', 'active-brand');
    }

    public function test_brand_detail_includes_its_active_products(): void
    {
        $brand = Brand::query()->create([
            'name' => 'Active Brand',
            'slug' => 'active-brand',
            'description' => 'Brand description',
            'logo_path' => 'brands/active.png',
        ]);
        $category = Category::query()->create(['name' => 'Parts', 'slug' => 'parts']);
        $this->createProduct($brand, $category, [
            'name' => 'Active Product',
            'slug' => 'active-product',
            'is_active' => true,
        ]);
        $this->createProduct($brand, $category, [
            'name' => 'Inactive Product',
            'slug' => 'inactive-product',
            'is_active' => false,
        ]);

        $this->getJson('/api/v1/brands/active-brand')
            ->assertOk()
            ->assertJsonPath('data.name', 'Active Brand')
            ->assertJsonPath('data.description', 'Brand description')
            ->assertJsonCount(1, 'data.products')
            ->assertJsonPath('data.products.0.slug', 'active-product')
            ->assertJsonPath('data.products_pagination.total', 1);
    }

    public function test_brand_products_are_paginated(): void
    {
        $brand = Brand::query()->create(['name' => 'Brand', 'slug' => 'brand']);
        $category = Category::query()->create(['name' => 'Parts', 'slug' => 'parts']);
        $this->createProduct($brand, $category, ['name' => 'Product A', 'slug' => 'product-a']);
        $this->createProduct($brand, $category, ['name' => 'Product B', 'slug' => 'product-b']);

        $this->getJson('/api/v1/brands/brand?per_page=1&page=2')
            ->assertOk()
            ->assertJsonCount(1, 'data.products')
            ->assertJsonPath('data.products.0.slug', 'product-b')
            ->assertJsonPath('data.products_pagination.current_page', 2)
            ->assertJsonPath('data.products_pagination.per_page', 1)
            ->assertJsonPath('data.products_pagination.total', 2);
    }

    public function test_brand_detail_hides_inactive_brands_and_validates_pagination(): void
    {
        Brand::query()->create([
            'name' => 'Inactive Brand',
            'slug' => 'inactive-brand',
            'is_active' => false,
        ]);

        $this->getJson('/api/v1/brands/inactive-brand')->assertNotFound();
        $this->getJson('/api/v1/brands/unknown-brand')->assertNotFound();
        $this->getJson('/api/v1/brands/active-brand?per_page=101')
            ->assertUnprocessable()
            ->assertJsonValidationErrors('per_page');
    }

    /**
     * @param array<string, mixed> $attributes
     */
    private function createProduct(Brand $brand, Category $category, array $attributes = []): Product
    {
        $product = Product::query()->create(array_merge([
            'brand_id' => $brand->id,
            'category_id' => $category->id,
            'name' => 'Product',
            'slug' => 'product-'.uniqid(),
            'is_active' => true,
        ], $attributes));

        $product->brands()->sync([$brand->id]);

        return $product;
    }
}
