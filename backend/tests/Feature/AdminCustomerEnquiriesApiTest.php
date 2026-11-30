<?php

namespace Tests\Feature;

use App\Models\Brand;
use App\Models\Category;
use App\Models\CustomerEnquiry;
use App\Models\Product;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class AdminCustomerEnquiriesApiTest extends TestCase
{
    use RefreshDatabase;

    public function test_admin_can_list_paginated_enquiries_with_associated_products(): void
    {
        $product = $this->createProduct();
        $this->createEnquiry(['name' => 'Older enquiry']);
        $newest = $this->createEnquiry([
            'name' => 'Product enquiry',
            'product_id' => $product->id,
        ]);

        $this->withToken($this->createAdminToken())
            ->getJson('/api/v1/admin/customer-enquiries?per_page=1&page=1')
            ->assertOk()
            ->assertJsonCount(1, 'data')
            ->assertJsonPath('data.0.id', $newest->id)
            ->assertJsonPath('data.0.product.name', 'Test Product')
            ->assertJsonPath('data.0.product.slug', 'test-product')
            ->assertJsonPath('meta.current_page', 1)
            ->assertJsonPath('meta.per_page', 1)
            ->assertJsonPath('meta.total', 2);
    }

    public function test_admin_can_view_an_enquiry_with_or_without_a_product(): void
    {
        $product = $this->createProduct();
        $withProduct = $this->createEnquiry(['product_id' => $product->id]);
        $withoutProduct = $this->createEnquiry([
            'name' => 'No product enquiry',
            'product_id' => null,
        ]);
        $token = $this->createAdminToken();

        $this->withToken($token)
            ->getJson('/api/v1/admin/customer-enquiries/'.$withProduct->id)
            ->assertOk()
            ->assertJsonPath('data.id', $withProduct->id)
            ->assertJsonPath('data.email', $withProduct->email)
            ->assertJsonPath('data.product.id', $product->id)
            ->assertJsonMissingPath('data.internal_notes');

        $this->withToken($token)
            ->getJson('/api/v1/admin/customer-enquiries/'.$withoutProduct->id)
            ->assertOk()
            ->assertJsonPath('data.id', $withoutProduct->id)
            ->assertJsonPath('data.product', null);
    }

    public function test_admin_can_filter_enquiries_by_supported_status(): void
    {
        $pending = $this->createEnquiry(['status' => 'pending']);
        $this->createEnquiry(['status' => 'contacted']);
        $this->createEnquiry(['status' => 'completed']);

        $this->withToken($this->createAdminToken())
            ->getJson('/api/v1/admin/customer-enquiries?status=pending')
            ->assertOk()
            ->assertJsonCount(1, 'data')
            ->assertJsonPath('data.0.id', $pending->id)
            ->assertJsonPath('data.0.status', 'pending');
    }

    public function test_admin_can_search_enquiries_by_name_email_or_phone(): void
    {
        $alice = $this->createEnquiry([
            'name' => 'Alice Example',
            'email' => 'alice@example.test',
            'phone' => '+1 555 123 4567',
        ]);
        $this->createEnquiry([
            'name' => 'Bob Example',
            'email' => 'bob@example.test',
            'phone' => '5557654321',
            'status' => 'contacted',
        ]);
        $token = $this->createAdminToken();

        foreach (['Alice', 'bob@example.test', '7654'] as $term) {
            $this->withToken($token)
                ->getJson('/api/v1/admin/customer-enquiries?search='.urlencode($term))
                ->assertOk()
                ->assertJsonCount(1, 'data');
        }

        $this->withToken($token)
            ->getJson('/api/v1/admin/customer-enquiries?status=completed&search=Alice')
            ->assertOk()
            ->assertJsonCount(0, 'data');

        $this->assertDatabaseHas('customer_enquiries', ['id' => $alice->id]);
    }

    public function test_admin_can_update_only_an_enquirys_status(): void
    {
        $enquiry = $this->createEnquiry([
            'name' => 'Original customer',
            'status' => 'pending',
        ]);

        $this->withToken($this->createAdminToken())
            ->patchJson('/api/v1/admin/customer-enquiries/'.$enquiry->id, [
                'status' => 'contacted',
                'name' => 'Changed customer',
            ])
            ->assertOk()
            ->assertJsonPath('data.status', 'contacted')
            ->assertJsonPath('data.name', 'Original customer');

        $this->assertDatabaseHas('customer_enquiries', [
            'id' => $enquiry->id,
            'name' => 'Original customer',
            'status' => 'contacted',
        ]);
    }

    public function test_admin_enquiry_routes_validate_filters_and_status_updates(): void
    {
        $enquiry = $this->createEnquiry();
        $token = $this->createAdminToken();

        $this->withToken($token)
            ->getJson('/api/v1/admin/customer-enquiries?status=approved&per_page=101&page=0')
            ->assertUnprocessable()
            ->assertJsonValidationErrors(['status', 'per_page', 'page']);

        $this->withToken($token)
            ->getJson('/api/v1/admin/customer-enquiries?search[]=invalid')
            ->assertUnprocessable()
            ->assertJsonValidationErrors('search');

        $this->withToken($token)
            ->patchJson('/api/v1/admin/customer-enquiries/'.$enquiry->id, [])
            ->assertUnprocessable()
            ->assertJsonValidationErrors('status');

        $this->withToken($token)
            ->patchJson('/api/v1/admin/customer-enquiries/'.$enquiry->id, ['status' => 'approved'])
            ->assertUnprocessable()
            ->assertJsonValidationErrors('status');

        $this->assertDatabaseHas('customer_enquiries', [
            'id' => $enquiry->id,
            'status' => 'pending',
        ]);
    }

    public function test_admin_customer_enquiry_routes_require_authentication_and_admin_ability(): void
    {
        $enquiry = $this->createEnquiry();
        $routes = [
            ['GET', '/api/v1/admin/customer-enquiries'],
            ['GET', '/api/v1/admin/customer-enquiries/'.$enquiry->id],
            ['PATCH', '/api/v1/admin/customer-enquiries/'.$enquiry->id],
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
            ->getJson('/api/v1/admin/customer-enquiries')
            ->assertForbidden();
    }

    private function createEnquiry(array $attributes = []): CustomerEnquiry
    {
        static $counter = 0;
        $counter++;

        return CustomerEnquiry::query()->create(array_merge([
            'name' => 'Customer '.$counter,
            'email' => 'customer'.$counter.'@example.test',
            'phone' => '555000'.str_pad((string) $counter, 4, '0', STR_PAD_LEFT),
            'message' => 'Please contact me about a product.',
            'status' => 'pending',
        ], $attributes));
    }

    private function createProduct(): Product
    {
        $brand = Brand::query()->create([
            'name' => 'Test Brand',
            'slug' => 'test-brand',
        ]);
        $category = Category::query()->create([
            'name' => 'Test Category',
            'slug' => 'test-category',
        ]);

        return Product::query()->create([
            'brand_id' => $brand->id,
            'category_id' => $category->id,
            'name' => 'Test Product',
            'slug' => 'test-product',
            'sku' => 'TEST-1',
        ]);
    }

    private function createAdminToken(): string
    {
        $admin = User::factory()->create();
        $admin->forceFill(['is_admin' => true])->save();

        return $admin->createToken('test-admin', ['admin'])->plainTextToken;
    }
}
