<?php

namespace Tests\Feature;

use App\Models\Brand;
use App\Models\Category;
use App\Models\Product;
use App\Models\ProductImage;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class PublicCatalogueApiTest extends TestCase
{
    use RefreshDatabase;

    public function test_products_endpoint_returns_active_products_with_related_data(): void
    {
        $brand = Brand::query()->create([
            'name' => 'Trimax',
            'slug' => 'trimax',
            'description' => 'Brand description',
        ]);
        $category = Category::query()->create([
            'name' => 'Brakes',
            'slug' => 'brakes',
            'description' => 'Category description',
        ]);
        $product = $this->createProduct($brand, $category, [
            'name' => 'Brake Pad',
            'slug' => 'brake-pad',
            'sku' => 'BP-100',
        ]);
        ProductImage::query()->create([
            'product_id' => $product->id,
            'path' => 'products/brake-pad.jpg',
            'alt_text' => 'Brake pad',
            'is_primary' => true,
        ]);
        $this->createProduct($brand, $category, [
            'name' => 'Inactive Part',
            'slug' => 'inactive-part',
            'is_active' => false,
        ]);

        $this->getJson('/api/v1/products')
            ->assertOk()
            ->assertJsonCount(1, 'data')
            ->assertJsonPath('data.0.slug', 'brake-pad')
            ->assertJsonPath('data.0.sku', 'BP-100')
            ->assertJsonPath('data.0.brand.slug', 'trimax')
            ->assertJsonPath('data.0.category.slug', 'brakes')
            ->assertJsonPath('data.0.images.0.path', 'products/brake-pad.jpg')
            ->assertJsonPath('meta.total', 1);
    }

    public function test_api_allows_browser_requests_from_both_public_site_hosts(): void
    {
        foreach (['https://trimaxauto.lk', 'https://www.trimaxauto.lk'] as $origin) {
            $this->get('/api/v1/products', [
                'Origin' => $origin,
                'Accept' => 'application/json',
            ])
                ->assertOk()
                ->assertHeader('Access-Control-Allow-Origin', $origin);
        }
    }

    public function test_products_endpoint_searches_name_and_sku_and_filters_by_brand_and_category(): void
    {
        $brand = Brand::query()->create(['name' => 'Brand A', 'slug' => 'brand-a']);
        $otherBrand = Brand::query()->create(['name' => 'Brand B', 'slug' => 'brand-b']);
        $category = Category::query()->create(['name' => 'Parts', 'slug' => 'parts']);
        $otherCategory = Category::query()->create(['name' => 'Tools', 'slug' => 'tools']);
        $this->createProduct($brand, $category, [
            'name' => 'Oil Filter',
            'slug' => 'oil-filter',
            'sku' => 'OF-200',
        ]);
        $this->createProduct($brand, $category, [
            'name' => 'Air Filter',
            'slug' => 'air-filter',
            'sku' => 'AF-300',
        ]);
        $this->createProduct($otherBrand, $otherCategory, [
            'name' => 'Oil Pump',
            'slug' => 'oil-pump',
            'sku' => 'OP-400',
        ]);

        $this->getJson('/api/v1/products?search=OF-200&brand_id='.$brand->id.'&category_id='.$category->id)
            ->assertOk()
            ->assertJsonCount(1, 'data')
            ->assertJsonPath('data.0.slug', 'oil-filter');

        $this->getJson('/api/v1/products?search=Oil')
            ->assertOk()
            ->assertJsonCount(2, 'data');
    }

    public function test_products_endpoint_paginates_results(): void
    {
        $brand = Brand::query()->create(['name' => 'Brand', 'slug' => 'brand']);
        $category = Category::query()->create(['name' => 'Parts', 'slug' => 'parts']);
        $this->createProduct($brand, $category, ['name' => 'Part A', 'slug' => 'part-a']);
        $this->createProduct($brand, $category, ['name' => 'Part B', 'slug' => 'part-b']);

        $this->getJson('/api/v1/products?per_page=1&page=2')
            ->assertOk()
            ->assertJsonCount(1, 'data')
            ->assertJsonPath('data.0.slug', 'part-b')
            ->assertJsonPath('meta.current_page', 2)
            ->assertJsonPath('meta.per_page', 1)
            ->assertJsonPath('meta.total', 2);
    }

    public function test_product_endpoint_returns_active_product_by_slug_with_related_data(): void
    {
        $brand = Brand::query()->create(['name' => 'Trimax', 'slug' => 'trimax']);
        $category = Category::query()->create(['name' => 'Brakes', 'slug' => 'brakes']);
        $product = $this->createProduct($brand, $category, [
            'name' => 'Brake Pad',
            'slug' => 'brake-pad',
            'sku' => 'BP-100',
        ]);
        ProductImage::query()->create([
            'product_id' => $product->id,
            'path' => 'products/brake-pad.jpg',
        ]);

        $this->getJson('/api/v1/products/brake-pad')
            ->assertOk()
            ->assertJsonPath('data.slug', 'brake-pad')
            ->assertJsonPath('data.brand.name', 'Trimax')
            ->assertJsonPath('data.category.name', 'Brakes')
            ->assertJsonPath('data.images.0.path', 'products/brake-pad.jpg');
    }

    public function test_product_endpoint_does_not_expose_inactive_or_unknown_products(): void
    {
        $brand = Brand::query()->create(['name' => 'Brand', 'slug' => 'brand']);
        $category = Category::query()->create(['name' => 'Parts', 'slug' => 'parts']);
        $this->createProduct($brand, $category, [
            'name' => 'Inactive Part',
            'slug' => 'inactive-part',
            'is_active' => false,
        ]);

        $this->getJson('/api/v1/products/inactive-part')->assertNotFound();
        $this->getJson('/api/v1/products/not-found')->assertNotFound();
    }

    public function test_products_endpoint_validates_filters_and_pagination(): void
    {
        $this->getJson('/api/v1/products?per_page=101')
            ->assertUnprocessable()
            ->assertJsonValidationErrors('per_page');

        $this->getJson('/api/v1/products?brand_id=999')
            ->assertUnprocessable()
            ->assertJsonValidationErrors('brand_id');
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
