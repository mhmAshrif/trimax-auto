<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Http\Resources\Api\V1\AdminCategoryResource;
use App\Models\Category;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\Rule;
use Symfony\Component\HttpFoundation\Response;

class AdminCategoryController extends Controller
{
    public function index(Request $request): AnonymousResourceCollection
    {
        $filters = $request->validate([
            'per_page' => ['sometimes', 'integer', 'min:1', 'max:100'],
            'page' => ['sometimes', 'integer', 'min:1'],
        ]);

        return AdminCategoryResource::collection(
            Category::query()
                ->withCount('products')
                ->orderBy('name')
                ->orderBy('id')
                ->paginate($filters['per_page'] ?? 15),
        );
    }

    public function store(Request $request): JsonResponse
    {
        $category = Category::query()->create($request->validate($this->rules()))
            ->loadCount('products');

        return (new AdminCategoryResource($category))
            ->response()
            ->setStatusCode(Response::HTTP_CREATED);
    }

    public function show(Category $category): AdminCategoryResource
    {
        return new AdminCategoryResource($category->loadCount('products'));
    }

    public function update(Request $request, Category $category): AdminCategoryResource
    {
        $category->update($request->validate($this->rules($category)));

        return new AdminCategoryResource($category->loadCount('products'));
    }

    public function destroy(Category $category): Response
    {
        return DB::transaction(function () use ($category): Response {
            $category = Category::query()
                ->whereKey($category->getKey())
                ->lockForUpdate()
                ->firstOrFail();

            if ($category->products()->exists()) {
                return response()->json([
                    'message' => 'This category cannot be deleted while products are associated with it.',
                ], Response::HTTP_CONFLICT);
            }

            $category->delete();

            return response()->noContent();
        });
    }

    private function rules(?Category $category = null): array
    {
        $required = $category ? 'sometimes' : 'required';
        $ignoreId = $category?->getKey();

        return [
            'name' => [
                $required,
                'string',
                'max:255',
                Rule::unique('categories', 'name')->ignore($ignoreId),
            ],
            'slug' => [
                $required,
                'string',
                'max:255',
                Rule::unique('categories', 'slug')->ignore($ignoreId),
            ],
            'description' => ['sometimes', 'nullable', 'string'],
            'is_active' => ['sometimes', 'boolean'],
        ];
    }
}
