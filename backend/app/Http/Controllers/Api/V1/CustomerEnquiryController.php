<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Http\Resources\Api\V1\CustomerEnquiryResource;
use App\Models\CustomerEnquiry;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;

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

        $enquiry = CustomerEnquiry::query()->create(array_merge($validated, [
            'status' => 'pending',
        ]))->load('product:id,name');

        return CustomerEnquiryResource::make($enquiry)
            ->response()
            ->setStatusCode(201);
    }
}
