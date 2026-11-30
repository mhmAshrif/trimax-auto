<?php

namespace Tests\Feature;

use App\Models\Brand;
use App\Models\Category;
use App\Models\CustomerEnquiry;
use App\Models\Product;
use App\Models\ProductImage;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class AdminProductsApiTest extends TestCase
{
    use RefreshDatabase;

    public function test_admin_can_create_a_product_with_all_supported_details_and_relations(): void
    {
        [$brand, $category] = $this->createCatalog();

        $response = $this->withToken($this->createAdminToken())
            ->postJson('/api/v1/admin/products', [
                'brand_id' => $brand->id,
                'category_id' => $category->id,
                'name' => 'Brake Pad Set',
                'slug' => 'brake-pad-set',
                'sku' => 'BP-100',
                'description' => 'Front brake pad set',
                'price' => 49.95,
                'stock_quantity' => 12,
                'is_active' => false,
                'is_featured' => true,
            ]);

        $response
            ->assertCreated()
            ->assertJsonPath('data.name', 'Brake Pad Set')
            ->assertJsonPath('data.slug', 'brake-pad-set')
            ->assertJsonPath('data.sku', 'BP-100')
            ->assertJsonPath('data.price', '49.95')
            ->assertJsonPath('data.stock_quantity', 12)
            ->assertJsonPath('data.is_active', false)
            ->assertJsonPath('data.is_featured', true)
            ->assertJsonPath('data.brand.name', 'Test Brand')
            ->assertJsonPath('data.category.name', 'Test Category')
            ->assertJsonCount(0, 'data.images');

        $this->assertDatabaseHas('products', [
            'slug' => 'brake-pad-set',
            'sku' => 'BP-100',
            'is_active' => false,
            'is_featured' => true,
        ]);
    }

    public function test_admin_product_index_includes_inactive_products_and_paginates(): void
    {
        [$brand, $category] = $this->createCatalog();
        $this->createProduct($brand, $category, ['name' => 'Active Part', 'slug' => 'active-part']);
        $inactive = $this->createProduct($brand, $category, [
            'name' => 'Inactive Part',
            'slug' => 'inactive-part',
            'is_active' => false,
        ]);

        $this->withToken($this->createAdminToken())
            ->getJson('/api/v1/admin/products?per_page=1&page=2')
            ->assertOk()
            ->assertJsonCount(1, 'data')
            ->assertJsonPath('data.0.id', $inactive->id)
            ->assertJsonPath('data.0.is_active', false)
            ->assertJsonPath('meta.current_page', 2)
            ->assertJsonPath('meta.per_page', 1)
            ->assertJsonPath('meta.total', 2);
    }

    public function test_admin_can_assign_multiple_brands_without_other_product_details(): void
    {
        $firstBrand = Brand::query()->create(['name' => 'Brand One', 'slug' => 'brand-one']);
        $secondBrand = Brand::query()->create(['name' => 'Brand Two', 'slug' => 'brand-two']);

        $response = $this->withToken($this->createAdminToken())
            ->postJson('/api/v1/admin/products', [
                'brand_ids' => [$firstBrand->id, $secondBrand->id],
            ]);

        $response
            ->assertCreated()
            ->assertJsonPath('data.name', 'Unnamed product')
            ->assertJsonCount(2, 'data.brands')
            ->assertJsonPath('data.brands.0.id', $firstBrand->id)
            ->assertJsonPath('data.brands.1.id', $secondBrand->id);

        $productId = $response->json('data.id');
        $this->assertDatabaseHas('brand_product', [
            'brand_id' => $firstBrand->id,
            'product_id' => $productId,
        ]);
        $this->assertDatabaseHas('brand_product', [
            'brand_id' => $secondBrand->id,
            'product_id' => $productId,
        ]);

        $this->getJson('/api/v1/products?brand_id='.$secondBrand->id)
            ->assertOk()
            ->assertJsonCount(1, 'data')
            ->assertJsonPath('data.0.brands.1.id', $secondBrand->id);
    }

    public function test_admin_can_retrieve_a_product_by_id_with_brand_category_and_images(): void
    {
        [$brand, $category] = $this->createCatalog();
        $product = $this->createProduct($brand, $category, [
            'name' => 'Brake Pad',
            'slug' => 'brake-pad',
            'is_active' => false,
        ]);
        ProductImage::query()->create([
            'product_id' => $product->id,
            'path' => 'products/brake-pad.jpg',
            'alt_text' => 'Brake pad',
            'is_primary' => true,
        ]);

        $this->withToken($this->createAdminToken())
            ->getJson('/api/v1/admin/products/'.$product->id)
            ->assertOk()
            ->assertJsonPath('data.id', $product->id)
            ->assertJsonPath('data.brand.name', 'Test Brand')
            ->assertJsonPath('data.category.name', 'Test Category')
            ->assertJsonPath('data.images.0.path', 'products/brake-pad.jpg')
            ->assertJsonPath('data.images.0.is_primary', true);
    }

    public function test_admin_can_update_product_details(): void
    {
        [$brand, $category] = $this->createCatalog();
        $product = $this->createProduct($brand, $category, [
            'name' => 'Original Part',
            'slug' => 'original-part',
            'sku' => 'ORIGINAL-1',
        ]);

        $this->withToken($this->createAdminToken())
            ->patchJson('/api/v1/admin/products/'.$product->id, [
                'name' => 'Updated Part',
                'slug' => 'updated-part',
                'sku' => 'UPDATED-1',
                'price' => 125.50,
                'stock_quantity' => 4,
                'is_active' => false,
                'is_featured' => true,
            ])
            ->assertOk()
            ->assertJsonPath('data.name', 'Updated Part')
            ->assertJsonPath('data.slug', 'updated-part')
            ->assertJsonPath('data.sku', 'UPDATED-1')
            ->assertJsonPath('data.price', '125.50')
            ->assertJsonPath('data.stock_quantity', 4)
            ->assertJsonPath('data.is_active', false)
            ->assertJsonPath('data.is_featured', true);
    }

    public function test_admin_can_delete_a_product_without_losing_enquiries(): void
    {
        [$brand, $category] = $this->createCatalog();
        $product = $this->createProduct($brand, $category);
        $image = ProductImage::query()->create([
            'product_id' => $product->id,
            'path' => 'products/product.jpg',
        ]);
        $enquiry = CustomerEnquiry::query()->create([
            'product_id' => $product->id,
            'name' => 'Test Customer',
            'email' => 'customer@example.test',
            'message' => 'Question about this product',
            'status' => 'pending',
        ]);

        $this->withToken($this->createAdminToken())
            ->deleteJson('/api/v1/admin/products/'.$product->id)
            ->assertNoContent();

        $this->assertDatabaseMissing('products', ['id' => $product->id]);
        $this->assertDatabaseMissing('product_images', ['id' => $image->id]);
        $this->assertDatabaseHas('customer_enquiries', [
            'id' => $enquiry->id,
            'product_id' => null,
        ]);
    }

    public function test_admin_product_endpoints_validate_inputs_and_unique_sku_and_slug(): void
    {
        [$brand, $category] = $this->createCatalog();
        $existing = $this->createProduct($brand, $category, [
            'slug' => 'existing-product',
            'sku' => 'EXISTING-SKU',
        ]);
        $token = $this->createAdminToken();

        $this->withToken($token)
            ->postJson('/api/v1/admin/products', [])
            ->assertCreated()
            ->assertJsonPath('data.name', 'Unnamed product')
            ->assertJsonPath('data.category', null)
            ->assertJsonCount(0, 'data.brands');

        $this->withToken($token)
            ->postJson('/api/v1/admin/products', [
                'brand_id' => 999,
                'category_id' => 999,
                'name' => 'Invalid Part',
                'slug' => 'invalid-part',
                'price' => -1,
                'stock_quantity' => -1,
                'is_active' => 'yes',
            ])
            ->assertUnprocessable()
            ->assertJsonValidationErrors([
                'brand_id',
                'category_id',
                'price',
                'stock_quantity',
                'is_active',
            ]);

        $this->withToken($token)
            ->postJson('/api/v1/admin/products', [
                'brand_id' => $brand->id,
                'category_id' => $category->id,
                'name' => 'Invalid Price',
                'slug' => 'invalid-price',
                'price' => 49.999,
            ])
            ->assertUnprocessable()
            ->assertJsonValidationErrors('price');

        $this->withToken($token)
            ->postJson('/api/v1/admin/products', [
                'brand_id' => $brand->id,
                'category_id' => $category->id,
                'name' => 'Duplicate SKU',
                'slug' => 'duplicate-sku',
                'sku' => 'EXISTING-SKU',
            ])
            ->assertUnprocessable()
            ->assertJsonValidationErrors('sku');

        $this->withToken($token)
            ->postJson('/api/v1/admin/products', [
                'brand_id' => $brand->id,
                'category_id' => $category->id,
                'name' => 'Duplicate Slug',
                'slug' => 'existing-product',
                'sku' => 'NEW-SKU',
            ])
            ->assertUnprocessable()
            ->assertJsonValidationErrors('slug');

        $this->withToken($token)
            ->patchJson('/api/v1/admin/products/'.$existing->id, [
                'sku' => 'EXISTING-SKU',
                'slug' => 'existing-product',
            ])
            ->assertOk()
            ->assertJsonPath('data.id', $existing->id);

        $another = $this->createProduct($brand, $category, [
            'slug' => 'another-product',
            'sku' => 'ANOTHER-SKU',
        ]);

        $this->withToken($token)
            ->patchJson('/api/v1/admin/products/'.$existing->id, ['sku' => 'ANOTHER-SKU'])
            ->assertUnprocessable()
            ->assertJsonValidationErrors('sku');

        $this->withToken($token)
            ->patchJson('/api/v1/admin/products/'.$existing->id, ['slug' => 'another-product'])
            ->assertUnprocessable()
            ->assertJsonValidationErrors('slug');

        $this->assertDatabaseHas('products', ['id' => $another->id]);
    }

    public function test_admin_product_index_validates_pagination(): void
    {
        $this->withToken($this->createAdminToken())
            ->getJson('/api/v1/admin/products?per_page=101&page=0')
            ->assertUnprocessable()
            ->assertJsonValidationErrors(['per_page', 'page']);
    }

    public function test_all_admin_product_routes_reject_unauthenticated_and_non_admin_users(): void
    {
        [$brand, $category] = $this->createCatalog();
        $product = $this->createProduct($brand, $category);
        $routes = [
            ['GET', '/api/v1/admin/products'],
            ['POST', '/api/v1/admin/products'],
            ['GET', '/api/v1/admin/products/'.$product->id],
            ['PUT', '/api/v1/admin/products/'.$product->id],
            ['PATCH', '/api/v1/admin/products/'.$product->id],
            ['DELETE', '/api/v1/admin/products/'.$product->id],
        ];

        foreach ($routes as [$method, $uri]) {
            $this->json($method, $uri)->assertUnauthorized();
        }

        $nonAdmin = User::factory()->create();
        $nonAdminToken = $nonAdmin->createToken('test-token', ['admin'])->plainTextToken;

        foreach ($routes as [$method, $uri]) {
            $this->json($method, $uri, [], [
                'Authorization' => 'Bearer '.$nonAdminToken,
            ])->assertForbidden();
        }

        $admin = User::factory()->create();
        $admin->forceFill(['is_admin' => true])->save();
        $tokenWithoutAbility = $admin->createToken('test-token', [])->plainTextToken;

        $this->withToken($tokenWithoutAbility)
            ->getJson('/api/v1/admin/products')
            ->assertForbidden();
    }

    /**
     * @return array{Brand, Category}
     */
    private function createCatalog(): array
    {
        $brand = Brand::query()->create([
            'name' => 'Test Brand',
            'slug' => 'test-brand',
        ]);
        $category = Category::query()->create([
            'name' => 'Test Category',
            'slug' => 'test-category',
        ]);

        return [$brand, $category];
    }

    /**
     * @param  array<string, mixed>  $attributes
     */
    private function createProduct(Brand $brand, Category $category, array $attributes = []): Product
    {
        return Product::query()->create(array_merge([
            'brand_id' => $brand->id,
            'category_id' => $category->id,
            'name' => 'Test Product',
            'slug' => 'test-product-'.uniqid(),
        ], $attributes));
    }

    private function createAdminToken(): string
    {
        $admin = User::factory()->create();
        $admin->forceFill(['is_admin' => true])->save();

        return $admin->createToken('test-admin', ['admin'])->plainTextToken;
    }
}
