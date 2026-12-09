<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Http\Resources\Api\V1\SocialMediaLinkResource;
use App\Models\SocialMediaLink;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;
use Illuminate\Validation\Rule;
use Illuminate\Validation\ValidationException;
use Symfony\Component\HttpFoundation\Response;

class AdminSocialMediaLinkController extends Controller
{
    private const PLATFORMS = ['facebook', 'instagram', 'linkedin', 'tiktok'];

    public function index(): AnonymousResourceCollection
    {
        return SocialMediaLinkResource::collection(
            SocialMediaLink::query()->orderBy('platform')->get(),
        );
    }

    public function store(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'platform' => ['required', 'string', Rule::in(self::PLATFORMS), Rule::unique('social_media_links', 'platform')],
            'url' => ['required', 'string', 'url:http,https', 'max:2048'],
        ]);

        return (new SocialMediaLinkResource(SocialMediaLink::query()->create($validated)))
            ->response()
            ->setStatusCode(Response::HTTP_CREATED);
    }

    public function show(SocialMediaLink $socialLink): SocialMediaLinkResource
    {
        return new SocialMediaLinkResource($socialLink);
    }

    public function update(Request $request, SocialMediaLink $socialLink): SocialMediaLinkResource
    {
        $validated = $request->validate([
            'platform' => [
                'sometimes',
                'string',
                Rule::in(self::PLATFORMS),
                Rule::unique('social_media_links', 'platform')->ignore($socialLink->getKey()),
            ],
            'url' => ['sometimes', 'required', 'string', 'url:http,https', 'max:2048'],
        ]);

        if ($validated === []) {
            throw ValidationException::withMessages([
                'url' => 'Update the platform or provide a social media URL.',
            ]);
        }

        $socialLink->update($validated);

        return new SocialMediaLinkResource($socialLink->refresh());
    }

    public function destroy(SocialMediaLink $socialLink): Response
    {
        $socialLink->delete();

        return response()->noContent();
    }
}
