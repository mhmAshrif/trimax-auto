<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Http\Resources\Api\V1\ProductImageResource;
use App\Models\Product;
use Illuminate\Database\Eloquent\Collection;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Facades\Validator;
use Illuminate\Validation\Rule;
use Illuminate\Validation\ValidationException;
use RuntimeException;
use Symfony\Component\HttpFoundation\Response;
use Throwable;

class AdminProductImageController extends Controller
{
    public function index(Product $product): AnonymousResourceCollection
    {
        return ProductImageResource::collection(
            $product->images()
                ->orderBy('sort_order')
                ->orderBy('id')
                ->get(),
        );
    }

    public function store(Request $request, Product $product): JsonResponse
    {
        $validator = Validator::make($request->all(), [
            'images' => ['required', 'array', 'list', 'min:1'],
            'images.*' => [
                'required',
                'file',
                'image',
                'mimes:jpg,jpeg,png,webp',
                'extensions:jpg,jpeg,png,webp',
                'max:5120',
            ],
            'alt_text' => ['sometimes', 'array', 'list'],
            'alt_text.*' => ['nullable', 'string', 'max:255'],
            'sort_order' => ['sometimes', 'array', 'list'],
            'sort_order.*' => ['integer', 'min:0', 'max:65535'],
            'primary_image_index' => ['sometimes', 'nullable', 'integer', 'min:0'],
        ]);

        $validator->after(function ($validator) use ($request): void {
            $files = $request->file('images', []);
            $imageCount = is_array($files) ? count($files) : 0;
            $primaryIndex = $request->input('primary_image_index');

            if ($primaryIndex !== null && is_numeric($primaryIndex) && (int) $primaryIndex >= $imageCount) {
                $validator->errors()->add('primary_image_index', 'The selected primary image must be uploaded.');
            }

            foreach (['alt_text', 'sort_order'] as $field) {
                $values = $request->input($field, []);

                if (is_array($values) && count($values) > $imageCount) {
                    $validator->errors()->add($field, "The {$field} list cannot contain more entries than images.");
                }
            }
        });

        $validated = $validator->validate();
        $files = array_values($validated['images']);
        $altTexts = array_values($validated['alt_text'] ?? []);
        $sortOrders = array_values($validated['sort_order'] ?? []);
        $requestedPrimaryIndex = isset($validated['primary_image_index'])
            ? (int) $validated['primary_image_index']
            : null;
        $imageAttributes = [];

        foreach ($files as $index => $file) {
            $imageAttributes[] = [
                'file' => $file,
                'alt_text' => $altTexts[$index] ?? null,
                'sort_order' => isset($sortOrders[$index]) ? (int) $sortOrders[$index] : null,
            ];
        }

        $storedPaths = [];

        try {
            foreach ($imageAttributes as &$attributes) {
                $path = $attributes['file']->store("products/{$product->getKey()}", 'public');

                if (! is_string($path) || $path === '') {
                    throw new RuntimeException('A product image could not be stored.');
                }

                $storedPaths[] = $path;
                $attributes['path'] = $path;
                unset($attributes['file']);
            }
            unset($attributes);

            $images = DB::transaction(function () use ($product, $imageAttributes, $requestedPrimaryIndex): Collection {
                $lockedProduct = Product::query()
                    ->whereKey($product->getKey())
                    ->lockForUpdate()
                    ->firstOrFail();
                $primaryImageIndex = $requestedPrimaryIndex;
                $existingPrimary = $lockedProduct->images()
                    ->where('is_primary', true)
                    ->orderBy('id')
                    ->first();

                if ($primaryImageIndex === null && $existingPrimary === null) {
                    $primaryImageIndex = 0;
                }

                $lockedProduct->images()->update(['is_primary' => false]);

                if ($primaryImageIndex === null) {
                    $existingPrimary?->update(['is_primary' => true]);
                }

                $maximumSortOrder = $lockedProduct->images()->max('sort_order');
                $nextSortOrder = $maximumSortOrder === null ? 0 : (int) $maximumSortOrder + 1;
                $createdImageIds = [];

                foreach ($imageAttributes as $index => $attributes) {
                    $sortOrder = $attributes['sort_order'] ?? $nextSortOrder + $index;

                    if ($sortOrder > 65535) {
                        throw ValidationException::withMessages([
                            'sort_order' => 'The resulting sort order exceeds the supported range.',
                        ]);
                    }

                    $attributes['sort_order'] = $sortOrder;
                    $attributes['is_primary'] = $index === $primaryImageIndex;
                    $createdImageIds[] = $lockedProduct->images()->create($attributes)->getKey();
                }

                return $lockedProduct->images()
                    ->whereKey($createdImageIds)
                    ->orderBy('sort_order')
                    ->orderBy('id')
                    ->get();
            });
        } catch (Throwable $exception) {
            if ($storedPaths !== [] && ! Storage::disk('public')->delete($storedPaths)) {
                throw new RuntimeException(
                    'Product image files could not be cleaned up after the upload failed.',
                    previous: $exception,
                );
            }

            throw $exception;
        }

        return ProductImageResource::collection($images)
            ->response()
            ->setStatusCode(Response::HTTP_CREATED);
    }

    public function updateOrder(Request $request, Product $product): AnonymousResourceCollection
    {
        $validated = $request->validate([
            'images' => ['required', 'array', 'list', 'min:1'],
            'images.*.id' => [
                'required',
                'integer',
                'distinct',
                Rule::exists('product_images', 'id')->where('product_id', $product->getKey()),
            ],
            'images.*.sort_order' => ['required', 'integer', 'min:0', 'max:65535'],
        ]);

        $images = DB::transaction(function () use ($product, $validated): Collection {
            $lockedProduct = Product::query()
                ->whereKey($product->getKey())
                ->lockForUpdate()
                ->firstOrFail();

            foreach ($validated['images'] as $attributes) {
                $lockedProduct->images()
                    ->whereKey($attributes['id'])
                    ->update(['sort_order' => $attributes['sort_order']]);
            }

            return $lockedProduct->images()
                ->orderBy('sort_order')
                ->orderBy('id')
                ->get();
        });

        return ProductImageResource::collection($images);
    }

    public function selectPrimary(Product $product, int $image): ProductImageResource
    {
        $productImage = DB::transaction(function () use ($product, $image) {
            $lockedProduct = Product::query()
                ->whereKey($product->getKey())
                ->lockForUpdate()
                ->firstOrFail();
            $productImage = $lockedProduct->images()->findOrFail($image);

            $lockedProduct->images()->update(['is_primary' => false]);
            $productImage->update(['is_primary' => true]);

            return $productImage->refresh();
        });

        return new ProductImageResource($productImage);
    }

    public function destroy(Product $product, int $image): Response
    {
        DB::transaction(function () use ($product, $image): void {
            $lockedProduct = Product::query()
                ->whereKey($product->getKey())
                ->lockForUpdate()
                ->firstOrFail();
            $productImage = $lockedProduct->images()->findOrFail($image);
            $wasPrimary = $productImage->is_primary;

            if (! Storage::disk('public')->delete($productImage->path)) {
                throw new RuntimeException('The product image file could not be deleted.');
            }

            if (! $productImage->delete()) {
                throw new RuntimeException('The product image record could not be deleted.');
            }

            if ($wasPrimary) {
                $lockedProduct->images()->update(['is_primary' => false]);
                $lockedProduct->images()
                    ->orderBy('sort_order')
                    ->orderBy('id')
                    ->first()
                    ?->update(['is_primary' => true]);
            }
        });

        return response()->noContent();
    }
}
