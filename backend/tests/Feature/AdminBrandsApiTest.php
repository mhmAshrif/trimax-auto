<?php

namespace Tests\Feature;

use App\Models\Brand;
use App\Models\Category;
use App\Models\Product;
use App\Models\User;
use Illuminate\Database\QueryException;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class AdminBrandsApiTest extends TestCase
{
    use RefreshDatabase;

    public function test_admin_can_create_a_brand_with_a_product_count(): void
    {
        $this->withToken($this->createAdminToken())
            ->postJson('/api/v1/admin/brands', [
                'name' => 'Trimax Parts',
                'slug' => 'trimax-parts',
                'description' => 'Vehicle parts and accessories',
                'is_active' => false,
            ])
            ->assertCreated()
            ->assertJsonPath('data.name', 'Trimax Parts')
            ->assertJsonPath('data.slug', 'trimax-parts')
            ->assertJsonPath('data.description', 'Vehicle parts and accessories')
            ->assertJsonPath('data.is_active', false)
            ->assertJsonPath('data.products_count', 0);

        $this->assertDatabaseHas('brands', [
            'name' => 'Trimax Parts',
            'slug' => 'trimax-parts',
            'is_active' => false,
        ]);
    }

    public function test_admin_brand_index_includes_inactive_brands_and_paginates(): void
    {
        Brand::query()->create([
            'name' => 'Brand A',
            'slug' => 'brand-a',
            'is_active' => true,
        ]);
        $inactive = Brand::query()->create([
            'name' => 'Brand B',
            'slug' => 'brand-b',
            'is_active' => false,
        ]);

        $this->withToken($this->createAdminToken())
            ->getJson('/api/v1/admin/brands?per_page=1&page=2')
            ->assertOk()
            ->assertJsonCount(1, 'data')
            ->assertJsonPath('data.0.id', $inactive->id)
            ->assertJsonPath('data.0.is_active', false)
            ->assertJsonPath('data.0.products_count', 0)
            ->assertJsonPath('meta.current_page', 2)
            ->assertJsonPath('meta.per_page', 1)
            ->assertJsonPath('meta.total', 2);
    }

    public function test_admin_can_retrieve_a_brand_by_id_with_product_count(): void
    {
        $brand = $this->createBrand();
        $this->createProduct($brand, 'part-one');
        $this->createProduct($brand, 'part-two');

        $this->withToken($this->createAdminToken())
            ->getJson('/api/v1/admin/brands/'.$brand->id)
            ->assertOk()
            ->assertJsonPath('data.id', $brand->id)
            ->assertJsonPath('data.name', 'Test Brand')
            ->assertJsonPath('data.products_count', 2);
    }

    public function test_admin_can_update_brand_details(): void
    {
        $brand = $this->createBrand();

        $this->withToken($this->createAdminToken())
            ->patchJson('/api/v1/admin/brands/'.$brand->id, [
                'name' => 'Updated Brand',
                'slug' => 'updated-brand',
                'description' => 'Updated description',
                'is_active' => false,
            ])
            ->assertOk()
            ->assertJsonPath('data.name', 'Updated Brand')
            ->assertJsonPath('data.slug', 'updated-brand')
            ->assertJsonPath('data.description', 'Updated description')
            ->assertJsonPath('data.is_active', false)
            ->assertJsonPath('data.products_count', 0);
    }

    public function test_admin_can_delete_a_brand_without_products(): void
    {
        $brand = $this->createBrand();

        $this->withToken($this->createAdminToken())
            ->deleteJson('/api/v1/admin/brands/'.$brand->id)
            ->assertNoContent();

        $this->assertDatabaseMissing('brands', ['id' => $brand->id]);
    }

    public function test_admin_cannot_delete_a_brand_that_has_products(): void
    {
        $brand = $this->createBrand();
        $product = $this->createProduct($brand, 'associated-part');

        $this->withToken($this->createAdminToken())
            ->deleteJson('/api/v1/admin/brands/'.$brand->id)
            ->assertStatus(409)
            ->assertJsonPath(
                'message',
                'This brand cannot be deleted while products are associated with it.',
            );

        $this->assertDatabaseHas('brands', ['id' => $brand->id]);
        $this->assertDatabaseHas('products', ['id' => $product->id, 'brand_id' => $brand->id]);
    }

    public function test_brand_endpoints_validate_required_fields_types_and_pagination(): void
    {
        $token = $this->createAdminToken();

        $this->withToken($token)
            ->postJson('/api/v1/admin/brands', [])
            ->assertUnprocessable()
            ->assertJsonValidationErrors(['name', 'slug']);

        $this->withToken($token)
            ->postJson('/api/v1/admin/brands', [
                'name' => ['not', 'a', 'string'],
                'slug' => ['not', 'a', 'string'],
                'description' => ['not', 'a', 'string'],
                'is_active' => 'yes',
            ])
            ->assertUnprocessable()
            ->assertJsonValidationErrors(['name', 'slug', 'description', 'is_active']);

        $this->withToken($token)
            ->getJson('/api/v1/admin/brands?per_page=101&page=0')
            ->assertUnprocessable()
            ->assertJsonValidationErrors(['per_page', 'page']);
    }

    public function test_brand_names_and_slugs_must_be_unique_on_create_and_update(): void
    {
        $existing = $this->createBrand('Existing Brand', 'existing-brand');
        $another = $this->createBrand('Another Brand', 'another-brand');
        $token = $this->createAdminToken();

        $this->withToken($token)
            ->postJson('/api/v1/admin/brands', [
                'name' => 'Existing Brand',
                'slug' => 'new-brand',
            ])
            ->assertUnprocessable()
            ->assertJsonValidationErrors('name');

        $this->withToken($token)
            ->postJson('/api/v1/admin/brands', [
                'name' => 'New Brand',
                'slug' => 'existing-brand',
            ])
            ->assertUnprocessable()
            ->assertJsonValidationErrors('slug');

        $this->withToken($token)
            ->patchJson('/api/v1/admin/brands/'.$existing->id, [
                'name' => 'Existing Brand',
                'slug' => 'existing-brand',
            ])
            ->assertOk();

        $this->withToken($token)
            ->patchJson('/api/v1/admin/brands/'.$existing->id, ['name' => $another->name])
            ->assertUnprocessable()
            ->assertJsonValidationErrors('name');

        $this->withToken($token)
            ->patchJson('/api/v1/admin/brands/'.$existing->id, ['slug' => $another->slug])
            ->assertUnprocessable()
            ->assertJsonValidationErrors('slug');
    }

    public function test_brand_name_is_also_unique_in_the_database(): void
    {
        $this->createBrand('Duplicate Name', 'duplicate-name-one');

        $this->expectException(QueryException::class);
        $this->createBrand('Duplicate Name', 'duplicate-name-two');
    }

    public function test_all_admin_brand_routes_reject_unauthenticated_and_non_admin_users(): void
    {
        $brand = $this->createBrand();
        $routes = [
            ['GET', '/api/v1/admin/brands'],
            ['POST', '/api/v1/admin/brands'],
            ['GET', '/api/v1/admin/brands/'.$brand->id],
            ['PUT', '/api/v1/admin/brands/'.$brand->id],
            ['PATCH', '/api/v1/admin/brands/'.$brand->id],
            ['DELETE', '/api/v1/admin/brands/'.$brand->id],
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
            ->getJson('/api/v1/admin/brands')
            ->assertForbidden();
    }

    private function createBrand(string $name = 'Test Brand', string $slug = 'test-brand'): Brand
    {
        return Brand::query()->create([
            'name' => $name,
            'slug' => $slug,
        ]);
    }

    private function createProduct(Brand $brand, string $slug): Product
    {
        $category = Category::query()->create([
            'name' => 'Test Category '.$slug,
            'slug' => 'test-category-'.$slug,
        ]);

        $product = Product::query()->create([
            'brand_id' => $brand->id,
            'category_id' => $category->id,
            'name' => 'Test Product',
            'slug' => $slug,
        ]);

        $product->brands()->sync([$brand->id]);

        return $product;
    }

    private function createAdminToken(): string
    {
        $admin = User::factory()->create();
        $admin->forceFill(['is_admin' => true])->save();

        return $admin->createToken('test-admin', ['admin'])->plainTextToken;
    }
}
