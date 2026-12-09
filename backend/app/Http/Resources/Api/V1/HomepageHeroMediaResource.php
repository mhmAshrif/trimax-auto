<?php

namespace App\Http\Resources\Api\V1;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class HomepageHeroMediaResource extends JsonResource
{
    /**
     * @return array<string, mixed>
     */
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'path' => $this->path,
            'media_type' => $this->media_type,
            'url' => $request->getSchemeAndHttpHost().'/storage/'.ltrim((string) $this->path, '/'),
            'alt_text' => $this->alt_text,
        ];
    }
}