<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Http\Resources\Api\V1\CustomerEnquiryResource;
use App\Mail\CustomerEnquiryReceived;
use App\Models\CustomerEnquiry;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Mail;
use Illuminate\Validation\Rule;
use Symfony\Component\Mailer\Exception\TransportExceptionInterface;

class CustomerEnquiryController extends Controller
{
    public function store(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'name' => ['required', 'string', 'max:255'],
            'email' => ['required', 'string', 'email:rfc', 'max:255'],
            'phone' => ['required', 'string', 'max:32', 'regex:/^\+?(?=(?:\D*\d){7,}$)[0-9()\s.-]+$/'],
            'subject' => ['sometimes', 'nullable', 'string', 'max:255'],
            'message' => ['required', 'string', 'max:5000'],
            'product_id' => [
                'sometimes',
                'nullable',
                'integer',
                Rule::exists('products', 'id')->where('is_active', true),
            ],
        ]);

        if (in_array(config('mail.default'), ['log', 'array'], true)) {
            return response()->json([
                'message' => 'Email delivery is not configured. Configure an SMTP mailer before accepting inquiries.',
            ], 503);
        }

        $enquiry = CustomerEnquiry::query()->create(array_merge($validated, [
            'status' => 'pending',
        ]))->load('product:id,name');

        try {
            Mail::to(config('mail.contact_inquiry_address'))
                ->send(new CustomerEnquiryReceived($enquiry));
        } catch (TransportExceptionInterface $exception) {
            Log::error('The customer inquiry email could not be delivered.', [
                'enquiry_id' => $enquiry->id,
                'exception' => $exception,
            ]);

            return response()->json([
                'message' => 'Your inquiry was saved, but its email could not be delivered. Please try again later.',
            ], 503);
        }

        return CustomerEnquiryResource::make($enquiry)
            ->response()
            ->setStatusCode(201);
    }
}
