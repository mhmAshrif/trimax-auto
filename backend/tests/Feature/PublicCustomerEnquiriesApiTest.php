<?php

namespace Tests\Feature;

use App\Models\Brand;
use App\Models\Category;
use App\Mail\CustomerEnquiryReceived;
use App\Models\CustomerEnquiry;
use App\Models\Product;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Mail;
use Tests\TestCase;

class PublicCustomerEnquiriesApiTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();
        config(['mail.default' => 'smtp']);
        Mail::fake();
    }

    public function test_visitors_can_submit_an_enquiry_with_a_product(): void
    {
        $product = $this->createProduct();

        $this->postJson('/api/v1/customer-enquiries', [
            'name' => 'Alex Visitor',
            'email' => 'alex@example.com',
            'phone' => '+1 555 123 4567',
            'subject' => 'Part availability',
            'message' => 'Please contact me about this part.',
            'product_id' => $product->id,
        ])
            ->assertCreated()
            ->assertJsonStructure(['data' => ['id', 'status']])
            ->assertJsonPath('data.status', 'pending')
            ->assertJsonMissingPath('data.email');

        $this->assertDatabaseHas('customer_enquiries', [
            'product_id' => $product->id,
            'name' => 'Alex Visitor',
            'email' => 'alex@example.com',
            'phone' => '+1 555 123 4567',
            'subject' => 'Part availability',
            'message' => 'Please contact me about this part.',
            'status' => 'pending',
        ]);

        Mail::assertSent(CustomerEnquiryReceived::class, function (CustomerEnquiryReceived $mail): bool {
            return $mail->hasTo('info@trimaxauto.lk')
                && $mail->hasReplyTo('alex@example.com')
                && $mail->enquiry->subject === 'Part availability';
        });
    }

    public function test_product_id_is_optional(): void
    {
        $this->postJson('/api/v1/customer-enquiries', [
            'name' => 'Alex Visitor',
            'email' => 'alex@example.com',
            'phone' => '5551234567',
            'message' => 'Please contact me.',
        ])
            ->assertCreated()
            ->assertJsonPath('data.status', 'pending');

        $this->assertDatabaseHas('customer_enquiries', [
            'product_id' => null,
            'email' => 'alex@example.com',
            'status' => 'pending',
        ]);
    }

    public function test_enquiry_submission_validates_required_and_malformed_fields(): void
    {
        $this->postJson('/api/v1/customer-enquiries', [])
            ->assertUnprocessable()
            ->assertJsonValidationErrors(['name', 'email', 'phone', 'message']);

        $this->postJson('/api/v1/customer-enquiries', [
            'name' => str_repeat('N', 256),
            'email' => 'not-an-email',
            'phone' => str_repeat('1', 33),
            'subject' => str_repeat('S', 256),
            'message' => str_repeat('M', 5001),
            'product_id' => 'not-an-id',
        ])
            ->assertUnprocessable()
            ->assertJsonValidationErrors(['name', 'email', 'phone', 'subject', 'message', 'product_id']);
    }

    public function test_inquiry_is_not_reported_as_sent_when_mailer_only_logs_messages(): void
    {
        config(['mail.default' => 'log']);

        $this->postJson('/api/v1/customer-enquiries', [
            'name' => 'Alex Visitor',
            'email' => 'alex@example.com',
            'phone' => '5551234567',
            'subject' => 'Part availability',
            'message' => 'Please contact me.',
        ])
            ->assertStatus(503)
            ->assertJsonPath(
                'message',
                'Email delivery is not configured. Configure an SMTP mailer before accepting inquiries.',
            );

        $this->assertDatabaseCount('customer_enquiries', 0);
        Mail::assertNothingSent();
    }

    public function test_product_id_must_reference_an_active_product(): void
    {
        $inactiveProduct = $this->createProduct(['is_active' => false]);

        $this->postJson('/api/v1/customer-enquiries', [
            'name' => 'Alex Visitor',
            'email' => 'alex@example.com',
            'phone' => '5551234567',
            'message' => 'Please contact me.',
            'product_id' => $inactiveProduct->id,
        ])
            ->assertUnprocessable()
            ->assertJsonValidationErrors('product_id');
    }

    public function test_phone_must_contain_at_least_seven_digits_and_only_phone_characters(): void
    {
        $this->postJson('/api/v1/customer-enquiries', [
            'name' => 'Alex Visitor',
            'email' => 'alex@example.com',
            'phone' => 'call me',
            'message' => 'Please contact me.',
        ])
            ->assertUnprocessable()
            ->assertJsonValidationErrors('phone');
    }

    public function test_public_input_cannot_set_enquiry_status_or_id(): void
    {
        $this->postJson('/api/v1/customer-enquiries', [
            'id' => 999,
            'name' => 'Alex Visitor',
            'email' => 'alex@example.com',
            'phone' => '5551234567',
            'message' => 'Please contact me.',
            'status' => 'approved',
        ])
            ->assertCreated()
            ->assertJsonPath('data.id', 1)
            ->assertJsonPath('data.status', 'pending');

        $this->assertDatabaseHas('customer_enquiries', [
            'id' => 1,
            'status' => 'pending',
        ]);
    }

    public function test_public_users_cannot_list_view_edit_or_delete_enquiries(): void
    {
        $enquiry = CustomerEnquiry::query()->create([
            'name' => 'Existing Visitor',
            'email' => 'existing@example.com',
            'phone' => '5551234567',
            'message' => 'Existing enquiry.',
            'status' => 'pending',
        ]);

        $this->getJson('/api/v1/customer-enquiries')->assertStatus(405);
        $this->getJson('/api/v1/customer-enquiries/'.$enquiry->id)->assertNotFound();
        $this->putJson('/api/v1/customer-enquiries/'.$enquiry->id, ['status' => 'approved'])
            ->assertNotFound();
        $this->patchJson('/api/v1/customer-enquiries/'.$enquiry->id, ['status' => 'approved'])
            ->assertNotFound();
        $this->deleteJson('/api/v1/customer-enquiries/'.$enquiry->id)->assertNotFound();

        $this->assertDatabaseHas('customer_enquiries', [
            'id' => $enquiry->id,
            'status' => 'pending',
        ]);
    }

    /**
     * @param array<string, mixed> $attributes
     */
    private function createProduct(array $attributes = []): Product
    {
        $brand = Brand::query()->create(['name' => 'Brand', 'slug' => 'brand']);
        $category = Category::query()->create(['name' => 'Category', 'slug' => 'category']);

        return Product::query()->create(array_merge([
            'brand_id' => $brand->id,
            'category_id' => $category->id,
            'name' => 'Product',
            'slug' => 'product',
            'is_active' => true,
        ], $attributes));
    }
}
