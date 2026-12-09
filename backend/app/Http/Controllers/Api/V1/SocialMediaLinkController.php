<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Http\Resources\Api\V1\SocialMediaLinkResource;
use App\Models\SocialMediaLink;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;

class SocialMediaLinkController extends Controller
{
    public function index(): AnonymousResourceCollection
    {
        return SocialMediaLinkResource::collection(
            SocialMediaLink::query()->orderBy('platform')->get(),
        );
    }
}
