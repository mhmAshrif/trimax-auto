<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Http\Resources\Api\V1\AdminProductResource;
use App\Models\Product;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;
use Illuminate\Validation\Rule;
use RuntimeException;
use Symfony\Component\HttpFoundation\Response;

class AdminProductController extends Controller
{
    public function index(Request $request): AnonymousResourceCollection
    {
        $filters = $request->validate([
            'per_page' => ['sometimes', 'integer', 'min:1', 'max:100'],
            'page' => ['sometimes', 'integer', 'min:1'],
        ]);

        return AdminProductResource::collection(
            Product::query()
                ->with($this->relationships())
                ->orderBy('id')
                ->paginate($filters['per_page'] ?? 15),
        );
    }

    public function store(Request $request): JsonResponse
    {
        $validated = $request->validate($this->rules());
        $brandIds = $this->getBrandIds($validated);
        $preferredSlug = $validated['slug'] ?? null;
        unset($validated['brand_ids']);
        $validated['brand_id'] = $brandIds[0] ?? null;
        $validated['name'] = $validated['name'] ?? '';
        $validated['slug'] = 'pending-'.Str::uuid();

        $product = DB::transaction(function () use ($validated, $brandIds, $preferredSlug): Product {
            $product = Product::query()->create($validated);
            $product->brands()->sync($brandIds);
            $product->update(['slug' => $this->uniqueSlug($product, $preferredSlug, $validated['name'])]);

            return $product->load($this->relationships());
        });

        return (new AdminProductResource($product))
            ->response()
            ->setStatusCode(Response::HTTP_CREATED);
    }

    public function show(Product $product): AdminProductResource
    {
        return new AdminProductResource($product->load($this->relationships()));
    }

    public function update(Request $request, Product $product): AdminProductResource
    {
        $validated = $request->validate($this->rules($product));
        $brandIds = $this->getBrandIds($validated, $product);
        $shouldSyncBrands = array_key_exists('brand_ids', $validated) || array_key_exists('brand_id', $validated);
        unset($validated['brand_ids']);

        if (array_key_exists('brand_id', $validated)) {
            unset($validated['brand_id']);
        }

        if (array_key_exists('name', $validated) && $validated['name'] === null) {
            $validated['name'] = '';
        }

        if (array_key_exists('slug', $validated) && !$validated['slug']) {
            $validated['slug'] = $this->uniqueSlug($product, null, $validated['name'] ?? $product->name);
        }

        DB::transaction(function () use ($product, $validated, $brandIds, $shouldSyncBrands): void {
            if ($shouldSyncBrands) {
                $validated['brand_id'] = $brandIds[0] ?? null;
            }

            $product->update($validated);

            if ($shouldSyncBrands) {
                $product->brands()->sync($brandIds);
            }
        });

        return new AdminProductResource($product->load($this->relationships()));
    }

    public function destroy(Product $product): Response
    {
        return DB::transaction(function () use ($product): Response {
            $product = Product::query()
                ->whereKey($product->getKey())
                ->lockForUpdate()
                ->firstOrFail();
            $imagePaths = $product->images()->pluck('path')->all();

            if ($imagePaths !== [] && ! Storage::disk('public')->delete($imagePaths)) {
                throw new RuntimeException('The product image files could not be deleted.');
            }

            $product->delete();

            return response()->noContent();
        });
    }

    private function relationships(): array
    {
        return [
            'brand',
            'brands',
            'category',
            'images' => fn (HasMany $query) => $query
                ->orderBy('sort_order')
                ->orderBy('id'),
        ];
    }

    private function rules(?Product $product = null): array
    {
        $ignoreId = $product?->getKey();

        return [
            'brand_ids' => ['sometimes', 'array'],
            'brand_ids.*' => ['integer', 'distinct', 'exists:brands,id'],
            'brand_id' => ['sometimes', 'nullable', 'integer', 'exists:brands,id'],
            'category_id' => ['sometimes', 'nullable', 'integer', 'exists:categories,id'],
            'name' => ['sometimes', 'nullable', 'string', 'max:255'],
            'slug' => [
                'sometimes',
                'nullable',
                'string',
                'max:255',
                Rule::unique('products', 'slug')->ignore($ignoreId),
            ],
            'sku' => [
                'sometimes',
                'nullable',
                'string',
                'max:255',
                Rule::unique('products', 'sku')->ignore($ignoreId),
            ],
            'description' => ['sometimes', 'nullable', 'string'],
            'price' => ['sometimes', 'nullable', 'numeric', 'decimal:0,2', 'min:0', 'max:99999999.99'],
            'stock_quantity' => [
                'sometimes',
                'nullable',
                'integer',
                'min:0',
                'max:4294967295',
            ],
            'is_active' => ['sometimes', 'boolean'],
            'is_featured' => ['sometimes', 'boolean'],
        ];
    }

    /**
     * @param  array<string, mixed>  $validated
     * @return array<int, int>
     */
    private function getBrandIds(array $validated, ?Product $product = null): array
    {
        if (array_key_exists('brand_ids', $validated)) {
            return $validated['brand_ids'] ?? [];
        }

        if (array_key_exists('brand_id', $validated)) {
            return $validated['brand_id'] === null ? [] : [(int) $validated['brand_id']];
        }

        return $product ? $product->brands()->pluck('brands.id')->all() : [];
    }

    private function uniqueSlug(Product $product, ?string $preferred, ?string $name): string
    {
        $base = Str::slug($preferred ?: $name ?: 'product') ?: 'product';
        $slug = $base;
        $suffix = 2;

        while (Product::query()->where('slug', $slug)->whereKeyNot($product->getKey())->exists()) {
            $slug = $base.'-'.$suffix;
            $suffix++;
        }

        return $slug;
    }
}
