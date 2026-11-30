<?php

namespace App\Http\Resources\Api\V1;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class BrandResource extends JsonResource
{
    /**
     * Transform the resource into an array.
     *
     * @return array<string, mixed>
     */
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'name' => $this->name,
            'slug' => $this->slug,
            'description' => $this->description,
            'logo_path' => $this->logo_path,
            'products' => ProductResource::collection($this->whenLoaded('products')),
            'products_pagination' => $this->whenLoaded('products', fn () => [
                'current_page' => $this->products->currentPage(),
                'last_page' => $this->products->lastPage(),
                'per_page' => $this->products->perPage(),
                'total' => $this->products->total(),
            ]),
        ];
    }
}
