<?php

namespace Tests\Feature;

use App\Models\Brand;
use App\Models\Category;
use App\Models\Product;
use App\Models\ProductImage;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;
use Tests\TestCase;

class AdminProductImagesApiTest extends TestCase
{
    use RefreshDatabase;

    public function test_admin_can_upload_multiple_images_and_retrieve_them(): void
    {
        Storage::fake('public');
        $product = $this->createProduct();

        $response = $this->withToken($this->createAdminToken())
            ->post('/api/v1/admin/products/'.$product->id.'/images', [
                'images' => [
                    UploadedFile::fake()->image('front.jpg')->size(5120),
                    UploadedFile::fake()->image('rear.webp'),
                ],
                'alt_text' => ['Front view', 'Rear view'],
                'sort_order' => [10, 20],
                'primary_image_index' => 1,
            ], ['Accept' => 'application/json']);

        $response
            ->assertCreated()
            ->assertJsonCount(2, 'data')
            ->assertJsonPath('data.0.alt_text', 'Front view')
            ->assertJsonPath('data.1.alt_text', 'Rear view')
            ->assertJsonPath('data.0.is_primary', false)
            ->assertJsonPath('data.1.is_primary', true);

        foreach ($response->json('data') as $image) {
            $this->assertStringStartsWith('products/'.$product->id.'/', $image['path']);
            $this->assertStringNotContainsString(storage_path(), $image['path']);
            $this->assertTrue(Storage::disk('public')->exists($image['path']));
        }

        $this->withToken($this->createAdminToken())
            ->getJson('/api/v1/admin/products/'.$product->id.'/images')
            ->assertOk()
            ->assertJsonCount(2, 'data')
            ->assertJsonPath('data.0.sort_order', 10)
            ->assertJsonPath('data.1.sort_order', 20)
            ->assertJsonPath('data.1.is_primary', true);
    }

    public function test_upload_rejects_non_images_and_images_over_five_megabytes(): void
    {
        Storage::fake('public');
        $product = $this->createProduct();

        $this->withToken($this->createAdminToken())
            ->post('/api/v1/admin/products/'.$product->id.'/images', [
                'images' => [
                    UploadedFile::fake()->create('notes.txt', 10, 'text/plain'),
                    UploadedFile::fake()->image('oversized.jpg')->size(5121),
                ],
            ], ['Accept' => 'application/json'])
            ->assertUnprocessable()
            ->assertJsonValidationErrors(['images.0', 'images.1']);

        $this->assertDatabaseCount('product_images', 0);
        $this->assertSame([], Storage::disk('public')->allFiles());
    }

    public function test_admin_can_select_a_primary_image_update_order_and_delete_it(): void
    {
        Storage::fake('public');
        $product = $this->createProduct();
        $token = $this->createAdminToken();

        $upload = $this->withToken($token)
            ->post('/api/v1/admin/products/'.$product->id.'/images', [
                'images' => [
                    UploadedFile::fake()->image('front.png'),
                    UploadedFile::fake()->image('rear.jpg'),
                ],
                'sort_order' => [0, 1],
            ], ['Accept' => 'application/json'])
            ->assertCreated()
            ->assertJsonPath('data.0.is_primary', true)
            ->assertJsonPath('data.1.is_primary', false);

        $images = $upload->json('data');
        $firstId = $images[0]['id'];
        $secondId = $images[1]['id'];
        $firstPath = $images[0]['path'];
        $secondPath = $images[1]['path'];

        $this->withToken($token)
            ->patchJson('/api/v1/admin/products/'.$product->id.'/images/'.$secondId.'/primary')
            ->assertOk()
            ->assertJsonPath('data.id', $secondId)
            ->assertJsonPath('data.is_primary', true);

        $this->assertDatabaseHas('product_images', ['id' => $firstId, 'is_primary' => false]);
        $this->assertDatabaseHas('product_images', ['id' => $secondId, 'is_primary' => true]);

        $this->withToken($token)
            ->patchJson('/api/v1/admin/products/'.$product->id.'/images/order', [
                'images' => [
                    ['id' => $firstId, 'sort_order' => 20],
                    ['id' => $secondId, 'sort_order' => 5],
                ],
            ])
            ->assertOk()
            ->assertJsonPath('data.0.id', $secondId)
            ->assertJsonPath('data.0.sort_order', 5)
            ->assertJsonPath('data.1.id', $firstId)
            ->assertJsonPath('data.1.sort_order', 20);

        $this->withToken($token)
            ->deleteJson('/api/v1/admin/products/'.$product->id.'/images/'.$secondId)
            ->assertNoContent();

        $this->assertFalse(Storage::disk('public')->exists($secondPath));
        $this->assertTrue(Storage::disk('public')->exists($firstPath));
        $this->assertDatabaseMissing('product_images', ['id' => $secondId]);
        $this->assertDatabaseHas('product_images', ['id' => $firstId, 'is_primary' => true]);
    }

    public function test_image_order_updates_cannot_include_another_products_image(): void
    {
        Storage::fake('public');
        $product = $this->createProduct();
        $otherProduct = $this->createProduct('other-product');
        $image = ProductImage::query()->create([
            'product_id' => $otherProduct->id,
            'path' => 'products/'.$otherProduct->id.'/other.jpg',
        ]);

        $this->withToken($this->createAdminToken())
            ->patchJson('/api/v1/admin/products/'.$product->id.'/images/order', [
                'images' => [['id' => $image->id, 'sort_order' => 0]],
            ])
            ->assertUnprocessable()
            ->assertJsonValidationErrors('images.0.id');
    }

    public function test_deleting_a_product_removes_its_uploaded_image_files(): void
    {
        Storage::fake('public');
        $product = $this->createProduct();
        $upload = $this->withToken($this->createAdminToken())
            ->post('/api/v1/admin/products/'.$product->id.'/images', [
                'images' => [UploadedFile::fake()->image('part.jpg')],
            ], ['Accept' => 'application/json'])
            ->assertCreated();
        $path = $upload->json('data.0.path');

        $this->withToken($this->createAdminToken())
            ->deleteJson('/api/v1/admin/products/'.$product->id)
            ->assertNoContent();

        $this->assertFalse(Storage::disk('public')->exists($path));
        $this->assertDatabaseMissing('products', ['id' => $product->id]);
        $this->assertDatabaseMissing('product_images', ['product_id' => $product->id]);
    }

    public function test_all_product_image_routes_require_admin_authentication_and_ability(): void
    {
        $product = $this->createProduct();
        $image = ProductImage::query()->create([
            'product_id' => $product->id,
            'path' => 'products/'.$product->id.'/existing.jpg',
        ]);
        $routes = [
            ['GET', '/api/v1/admin/products/'.$product->id.'/images'],
            ['POST', '/api/v1/admin/products/'.$product->id.'/images'],
            ['PATCH', '/api/v1/admin/products/'.$product->id.'/images/order'],
            ['PATCH', '/api/v1/admin/products/'.$product->id.'/images/'.$image->id.'/primary'],
            ['DELETE', '/api/v1/admin/products/'.$product->id.'/images/'.$image->id],
        ];

        foreach ($routes as [$method, $uri]) {
            $this->json($method, $uri)->assertUnauthorized();
        }

        $user = User::factory()->create();
        $token = $user->createToken('test-token', ['admin'])->plainTextToken;

        foreach ($routes as [$method, $uri]) {
            $this->json($method, $uri, [], [
                'Authorization' => 'Bearer '.$token,
            ])->assertForbidden();
        }

        $admin = User::factory()->create();
        $admin->forceFill(['is_admin' => true])->save();
        $tokenWithoutAbility = $admin->createToken('test-token', [])->plainTextToken;

        $this->withToken($tokenWithoutAbility)
            ->getJson('/api/v1/admin/products/'.$product->id.'/images')
            ->assertForbidden();
    }

    private function createProduct(string $slug = 'test-product'): Product
    {
        $brand = Brand::query()->create([
            'name' => 'Test Brand '.$slug,
            'slug' => 'test-brand-'.$slug,
        ]);
        $category = Category::query()->create([
            'name' => 'Test Category '.$slug,
            'slug' => 'test-category-'.$slug,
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
