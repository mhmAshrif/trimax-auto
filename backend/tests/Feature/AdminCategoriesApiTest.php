<?php

namespace Tests\Feature;

use App\Models\Brand;
use App\Models\Category;
use App\Models\Product;
use App\Models\User;
use Illuminate\Database\QueryException;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class AdminCategoriesApiTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();

        // The one-time category seed migration runs in every test database.
        // Clear it so these API tests start with an isolated category table.
        Category::query()->delete();
    }

    public function test_admin_can_create_a_category_with_product_count(): void
    {
        $this->withToken($this->createAdminToken())
            ->postJson('/api/v1/admin/categories', [
                'name' => 'Brake Parts',
                'slug' => 'brake-parts',
                'description' => 'Brake components',
                'is_active' => false,
            ])
            ->assertCreated()
            ->assertJsonPath('data.name', 'Brake Parts')
            ->assertJsonPath('data.slug', 'brake-parts')
            ->assertJsonPath('data.description', 'Brake components')
            ->assertJsonPath('data.is_active', false)
            ->assertJsonPath('data.products_count', 0);

        $this->assertDatabaseHas('categories', [
            'name' => 'Brake Parts',
            'slug' => 'brake-parts',
            'is_active' => false,
        ]);
    }

    public function test_admin_category_index_includes_inactive_categories_and_paginates(): void
    {
        Category::query()->create([
            'name' => 'Category A',
            'slug' => 'category-a',
            'is_active' => true,
        ]);
        $inactive = Category::query()->create([
            'name' => 'Category B',
            'slug' => 'category-b',
            'is_active' => false,
        ]);

        $this->withToken($this->createAdminToken())
            ->getJson('/api/v1/admin/categories?per_page=1&page=2')
            ->assertOk()
            ->assertJsonCount(1, 'data')
            ->assertJsonPath('data.0.id', $inactive->id)
            ->assertJsonPath('data.0.is_active', false)
            ->assertJsonPath('data.0.products_count', 0)
            ->assertJsonPath('meta.current_page', 2)
            ->assertJsonPath('meta.per_page', 1)
            ->assertJsonPath('meta.total', 2);
    }

    public function test_admin_can_retrieve_a_category_by_id_with_product_count(): void
    {
        $category = $this->createCategory();
        $this->createProduct($category, 'brake-pad');
        $this->createProduct($category, 'brake-disc');

        $this->withToken($this->createAdminToken())
            ->getJson('/api/v1/admin/categories/'.$category->id)
            ->assertOk()
            ->assertJsonPath('data.id', $category->id)
            ->assertJsonPath('data.name', 'Test Category')
            ->assertJsonPath('data.products_count', 2);
    }

    public function test_admin_can_update_category_details(): void
    {
        $category = $this->createCategory();

        $this->withToken($this->createAdminToken())
            ->patchJson('/api/v1/admin/categories/'.$category->id, [
                'name' => 'Updated Category',
                'slug' => 'updated-category',
                'description' => 'Updated description',
                'is_active' => false,
            ])
            ->assertOk()
            ->assertJsonPath('data.name', 'Updated Category')
            ->assertJsonPath('data.slug', 'updated-category')
            ->assertJsonPath('data.description', 'Updated description')
            ->assertJsonPath('data.is_active', false)
            ->assertJsonPath('data.products_count', 0);
    }

    public function test_admin_can_delete_a_category_without_products(): void
    {
        $category = $this->createCategory();

        $this->withToken($this->createAdminToken())
            ->deleteJson('/api/v1/admin/categories/'.$category->id)
            ->assertNoContent();

        $this->assertDatabaseMissing('categories', ['id' => $category->id]);
    }

    public function test_admin_cannot_delete_a_category_that_has_products(): void
    {
        $category = $this->createCategory();
        $product = $this->createProduct($category, 'associated-part');

        $this->withToken($this->createAdminToken())
            ->deleteJson('/api/v1/admin/categories/'.$category->id)
            ->assertStatus(409)
            ->assertJsonPath(
                'message',
                'This category cannot be deleted while products are associated with it.',
            );

        $this->assertDatabaseHas('categories', ['id' => $category->id]);
        $this->assertDatabaseHas('products', ['id' => $product->id, 'category_id' => $category->id]);
    }

    public function test_category_endpoints_validate_required_fields_types_and_pagination(): void
    {
        $token = $this->createAdminToken();

        $this->withToken($token)
            ->postJson('/api/v1/admin/categories', [])
            ->assertUnprocessable()
            ->assertJsonValidationErrors(['name', 'slug']);

        $this->withToken($token)
            ->postJson('/api/v1/admin/categories', [
                'name' => ['not', 'a', 'string'],
                'slug' => ['not', 'a', 'string'],
                'description' => ['not', 'a', 'string'],
                'is_active' => 'yes',
            ])
            ->assertUnprocessable()
            ->assertJsonValidationErrors(['name', 'slug', 'description', 'is_active']);

        $this->withToken($token)
            ->getJson('/api/v1/admin/categories?per_page=101&page=0')
            ->assertUnprocessable()
            ->assertJsonValidationErrors(['per_page', 'page']);
    }

    public function test_category_names_and_slugs_must_be_unique_on_create_and_update(): void
    {
        $existing = $this->createCategory('Existing Category', 'existing-category');
        $another = $this->createCategory('Another Category', 'another-category');
        $token = $this->createAdminToken();

        $this->withToken($token)
            ->postJson('/api/v1/admin/categories', [
                'name' => 'Existing Category',
                'slug' => 'new-category',
            ])
            ->assertUnprocessable()
            ->assertJsonValidationErrors('name');

        $this->withToken($token)
            ->postJson('/api/v1/admin/categories', [
                'name' => 'New Category',
                'slug' => 'existing-category',
            ])
            ->assertUnprocessable()
            ->assertJsonValidationErrors('slug');

        $this->withToken($token)
            ->patchJson('/api/v1/admin/categories/'.$existing->id, [
                'name' => 'Existing Category',
                'slug' => 'existing-category',
            ])
            ->assertOk();

        $this->withToken($token)
            ->patchJson('/api/v1/admin/categories/'.$existing->id, ['name' => $another->name])
            ->assertUnprocessable()
            ->assertJsonValidationErrors('name');

        $this->withToken($token)
            ->patchJson('/api/v1/admin/categories/'.$existing->id, ['slug' => $another->slug])
            ->assertUnprocessable()
            ->assertJsonValidationErrors('slug');
    }

    public function test_category_name_is_also_unique_in_the_database(): void
    {
        $this->createCategory('Duplicate Name', 'duplicate-name-one');

        $this->expectException(QueryException::class);
        $this->createCategory('Duplicate Name', 'duplicate-name-two');
    }

    public function test_all_admin_category_routes_reject_unauthenticated_and_non_admin_users(): void
    {
        $category = $this->createCategory();
        $routes = [
            ['GET', '/api/v1/admin/categories'],
            ['POST', '/api/v1/admin/categories'],
            ['GET', '/api/v1/admin/categories/'.$category->id],
            ['PUT', '/api/v1/admin/categories/'.$category->id],
            ['PATCH', '/api/v1/admin/categories/'.$category->id],
            ['DELETE', '/api/v1/admin/categories/'.$category->id],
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
            ->getJson('/api/v1/admin/categories')
            ->assertForbidden();
    }

    private function createCategory(string $name = 'Test Category', string $slug = 'test-category'): Category
    {
        return Category::query()->create([
            'name' => $name,
            'slug' => $slug,
        ]);
    }

    private function createProduct(Category $category, string $slug): Product
    {
        $brand = Brand::query()->create([
            'name' => 'Test Brand '.$slug,
            'slug' => 'test-brand-'.$slug,
        ]);

        return Product::query()->create([
            'brand_id' => $brand->id,
            'category_id' => $category->id,
            'name' => 'Test Product',
            'slug' => $slug,
        ]);
    }

    private function createAdminToken(): string
    {
        $admin = User::factory()->create();
        $admin->forceFill(['is_admin' => true])->save();

        return $admin->createToken('test-admin', ['admin'])->plainTextToken;
    }
}
