<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Http\Resources\Api\V1\AdminBrandResource;
use App\Models\Brand;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\Rule;
use Symfony\Component\HttpFoundation\Response;

class AdminBrandController extends Controller
{
    public function index(Request $request): AnonymousResourceCollection
    {
        $filters = $request->validate([
            'per_page' => ['sometimes', 'integer', 'min:1', 'max:100'],
            'page' => ['sometimes', 'integer', 'min:1'],
        ]);

        return AdminBrandResource::collection(
            Brand::query()
                ->withCount('products')
                ->orderBy('name')
                ->orderBy('id')
                ->paginate($filters['per_page'] ?? 15),
        );
    }

    public function store(Request $request): JsonResponse
    {
        $brand = Brand::query()->create($request->validate($this->rules()))
            ->loadCount('products');

        return (new AdminBrandResource($brand))
            ->response()
            ->setStatusCode(Response::HTTP_CREATED);
    }

    public function show(Brand $brand): AdminBrandResource
    {
        return new AdminBrandResource($brand->loadCount('products'));
    }

    public function update(Request $request, Brand $brand): AdminBrandResource
    {
        $brand->update($request->validate($this->rules($brand)));

        return new AdminBrandResource($brand->loadCount('products'));
    }

    public function destroy(Brand $brand): Response
    {
        return DB::transaction(function () use ($brand): Response {
            $brand = Brand::query()
                ->whereKey($brand->getKey())
                ->lockForUpdate()
                ->firstOrFail();

            if ($brand->products()->exists()) {
                return response()->json([
                    'message' => 'This brand cannot be deleted while products are associated with it.',
                ], Response::HTTP_CONFLICT);
            }

            $brand->delete();

            return response()->noContent();
        });
    }

    private function rules(?Brand $brand = null): array
    {
        $required = $brand ? 'sometimes' : 'required';
        $ignoreId = $brand?->getKey();

        return [
            'name' => [
                $required,
                'string',
                'max:255',
                Rule::unique('brands', 'name')->ignore($ignoreId),
            ],
            'slug' => [
                $required,
                'string',
                'max:255',
                Rule::unique('brands', 'slug')->ignore($ignoreId),
            ],
            'description' => ['sometimes', 'nullable', 'string'],
            'is_active' => ['sometimes', 'boolean'],
        ];
    }
}
