<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Http\Resources\Api\V1\ProductResource;
use App\Models\Product;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;

class ProductController extends Controller
{
    public function index(Request $request): AnonymousResourceCollection
    {
        $filters = $request->validate([
            'search' => ['sometimes', 'string', 'max:255'],
            'brand_id' => ['sometimes', 'integer', 'exists:brands,id'],
            'category_id' => ['sometimes', 'integer', 'exists:categories,id'],
            'per_page' => ['sometimes', 'integer', 'min:1', 'max:100'],
            'page' => ['sometimes', 'integer', 'min:1'],
        ]);

        $products = Product::query()
            ->where('is_active', true)
            ->with([
                'brand',
                'brands',
                'category',
                'images' => fn (HasMany $query) => $query
                    ->orderBy('sort_order')
                    ->orderBy('id'),
            ])
            ->when(
                isset($filters['search']),
                fn (Builder $query) => $query->where(function (Builder $query) use ($filters): void {
                    $query->where('name', 'like', '%'.$filters['search'].'%')
                        ->orWhere('sku', 'like', '%'.$filters['search'].'%');
                }),
            )
            ->when(
                isset($filters['brand_id']),
                fn (Builder $query) => $query->where(function (Builder $query) use ($filters): void {
                    $query->where('brand_id', $filters['brand_id'])
                        ->orWhereHas(
                            'brands',
                            fn (Builder $brandQuery) => $brandQuery->whereKey($filters['brand_id']),
                        );
                }),
            )
            ->when(
                isset($filters['category_id']),
                fn (Builder $query) => $query->where('category_id', $filters['category_id']),
            )
            ->orderBy('name')
            ->paginate($filters['per_page'] ?? 15);

        return ProductResource::collection($products);
    }

    public function show(string $slug): ProductResource
    {
        $product = Product::query()
            ->where('is_active', true)
            ->with([
                'brand',
                'brands',
                'category',
                'images' => fn (HasMany $query) => $query
                    ->orderBy('sort_order')
                    ->orderBy('id'),
            ])
            ->where('slug', $slug)
            ->firstOrFail();

        return new ProductResource($product);
    }
}
