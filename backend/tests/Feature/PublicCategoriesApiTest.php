<?php

namespace Tests\Feature;

use App\Models\Brand;
use App\Models\Category;
use App\Models\Product;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class PublicCategoriesApiTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();

        // The one-time category seed migration runs in every test database.
        // Clear it so public category queries test only this fixture.
        Category::query()->delete();
    }

    public function test_categories_endpoint_returns_only_active_categories(): void
    {
        Category::query()->create([
            'name' => 'Active Category',
            'slug' => 'active-category',
            'is_active' => true,
        ]);
        Category::query()->create([
            'name' => 'Inactive Category',
            'slug' => 'inactive-category',
            'is_active' => false,
        ]);

        $this->getJson('/api/v1/categories')
            ->assertOk()
            ->assertJsonCount(1, 'data')
            ->assertJsonPath('data.0.slug', 'active-category');
    }

    public function test_category_detail_includes_its_active_products(): void
    {
        $brand = Brand::query()->create(['name' => 'Brand', 'slug' => 'brand']);
        $category = Category::query()->create([
            'name' => 'Active Category',
            'slug' => 'active-category',
            'description' => 'Category description',
        ]);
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

        $this->getJson('/api/v1/categories/active-category')
            ->assertOk()
            ->assertJsonPath('data.name', 'Active Category')
            ->assertJsonPath('data.description', 'Category description')
            ->assertJsonCount(1, 'data.products')
            ->assertJsonPath('data.products.0.slug', 'active-product')
            ->assertJsonPath('data.products.0.brand.slug', 'brand')
            ->assertJsonPath('data.products_pagination.total', 1);
    }

    public function test_category_products_are_paginated(): void
    {
        $brand = Brand::query()->create(['name' => 'Brand', 'slug' => 'brand']);
        $category = Category::query()->create(['name' => 'Category', 'slug' => 'category']);
        $this->createProduct($brand, $category, ['name' => 'Product A', 'slug' => 'product-a']);
        $this->createProduct($brand, $category, ['name' => 'Product B', 'slug' => 'product-b']);

        $this->getJson('/api/v1/categories/category?per_page=1&page=2')
            ->assertOk()
            ->assertJsonCount(1, 'data.products')
            ->assertJsonPath('data.products.0.slug', 'product-b')
            ->assertJsonPath('data.products_pagination.current_page', 2)
            ->assertJsonPath('data.products_pagination.per_page', 1)
            ->assertJsonPath('data.products_pagination.total', 2);
    }

    public function test_category_detail_hides_inactive_categories_and_validates_pagination(): void
    {
        Category::query()->create([
            'name' => 'Inactive Category',
            'slug' => 'inactive-category',
            'is_active' => false,
        ]);

        $this->getJson('/api/v1/categories/inactive-category')->assertNotFound();
        $this->getJson('/api/v1/categories/unknown-category')->assertNotFound();
        $this->getJson('/api/v1/categories/active-category?per_page=101')
            ->assertUnprocessable()
            ->assertJsonValidationErrors('per_page');
    }

    /**
     * @param array<string, mixed> $attributes
     */
    private function createProduct(Brand $brand, Category $category, array $attributes = []): Product
    {
        return Product::query()->create(array_merge([
            'brand_id' => $brand->id,
            'category_id' => $category->id,
            'name' => 'Product',
            'slug' => 'product-'.uniqid(),
            'is_active' => true,
        ], $attributes));
    }
}
