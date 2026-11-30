<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Http\Resources\Api\V1\AdminCustomerEnquiryResource;
use App\Models\CustomerEnquiry;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;
use Illuminate\Validation\Rule;

class AdminCustomerEnquiryController extends Controller
{
    public function index(Request $request): AnonymousResourceCollection
    {
        $filters = $request->validate([
            'status' => ['sometimes', 'string', Rule::in(['pending', 'contacted', 'completed'])],
            'search' => ['sometimes', 'string', 'max:255'],
            'per_page' => ['sometimes', 'integer', 'min:1', 'max:100'],
            'page' => ['sometimes', 'integer', 'min:1'],
        ]);

        $enquiries = CustomerEnquiry::query()
            ->with('product:id,name,slug,sku')
            ->when(
                isset($filters['status']),
                fn (Builder $query) => $query->where('status', $filters['status']),
            )
            ->when(
                isset($filters['search']),
                fn (Builder $query) => $query->where(function (Builder $query) use ($filters): void {
                    $search = '%'.$filters['search'].'%';

                    $query->where('name', 'like', $search)
                        ->orWhere('email', 'like', $search)
                        ->orWhere('phone', 'like', $search);
                }),
            )
            ->orderByDesc('created_at')
            ->orderByDesc('id')
            ->paginate($filters['per_page'] ?? 15);

        return AdminCustomerEnquiryResource::collection($enquiries);
    }

    public function show(CustomerEnquiry $enquiry): AdminCustomerEnquiryResource
    {
        return new AdminCustomerEnquiryResource($enquiry->load('product:id,name,slug,sku'));
    }

    public function updateStatus(Request $request, CustomerEnquiry $enquiry): AdminCustomerEnquiryResource
    {
        $validated = $request->validate([
            'status' => ['required', 'string', Rule::in(['pending', 'contacted', 'completed'])],
        ]);

        $enquiry->update($validated);

        return new AdminCustomerEnquiryResource($enquiry->load('product:id,name,slug,sku'));
    }
}
