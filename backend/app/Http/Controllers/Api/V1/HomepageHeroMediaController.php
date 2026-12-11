<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Http\Resources\Api\V1\HomepageHeroMediaResource;
use App\Models\HomepageHeroMedia;
use Closure;
use Illuminate\Database\QueryException;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Storage;
use Illuminate\Validation\ValidationException;
use RuntimeException;
use Symfony\Component\HttpFoundation\Response;
use Throwable;

class HomepageHeroMediaController extends Controller
{
    private const SLOT = 'homepage_hero';

    public function publicShow(): JsonResponse
    {
        return $this->mediaResponse();
    }

    public function index(): JsonResponse
    {
        return $this->mediaResponse();
    }

    public function store(Request $request): JsonResponse
    {
        if ($this->currentMedia()) {
            return response()->json([
                'message' => 'Homepage hero media already exists. Update or delete it before creating another.',
            ], Response::HTTP_CONFLICT);
        }

        $validated = $request->validate([
            'media' => $this->mediaRules(required: true),
            'alt_text' => ['sometimes', 'nullable', 'string', 'max:255'],
        ]);

        $path = $validated['media']->store('homepage/hero', 'public');

        if (! is_string($path) || $path === '') {
            throw new RuntimeException('The homepage hero media could not be stored.');
        }

        try {
            $media = DB::transaction(fn (): HomepageHeroMedia => HomepageHeroMedia::query()->create([
                'slot' => self::SLOT,
                'path' => $path,
                'media_type' => $validated['media']->getMimeType(),
                'alt_text' => $validated['alt_text'] ?? null,
            ]));
        } catch (QueryException $exception) {
            if (! Storage::disk('public')->delete($path)) {
                throw new RuntimeException(
                    'The uploaded homepage hero image could not be cleaned up.',
                    previous: $exception,
                );
            }

            if ($this->currentMedia()) {
                return response()->json([
                    'message' => 'Homepage hero media already exists. Update or delete it before creating another.',
                ], Response::HTTP_CONFLICT);
            }

            throw $exception;
        } catch (Throwable $exception) {
            if (! Storage::disk('public')->delete($path)) {
                throw new RuntimeException(
                    'The uploaded homepage hero image could not be cleaned up.',
                    previous: $exception,
                );
            }

            throw $exception;
        }

        return (new HomepageHeroMediaResource($media))
            ->response()
            ->setStatusCode(Response::HTTP_CREATED);
    }

    public function show(HomepageHeroMedia $media): HomepageHeroMediaResource
    {
        return new HomepageHeroMediaResource($media);
    }

    public function update(Request $request, HomepageHeroMedia $media): HomepageHeroMediaResource
    {
        $validated = $request->validate([
            'media' => $this->mediaRules(required: false),
            'alt_text' => ['sometimes', 'nullable', 'string', 'max:255'],
        ]);

        if ($validated === []) {
            throw ValidationException::withMessages([
                'media' => 'Choose an image or video, or update its alternative text.',
            ]);
        }

        $oldPath = $media->path;
        $newPath = null;

        if (isset($validated['media'])) {
            $newPath = $validated['media']->store('homepage/hero', 'public');

            if (! is_string($newPath) || $newPath === '') {
                throw new RuntimeException('The replacement homepage hero media could not be stored.');
            }
        }

        try {
            $media->update([
                ...array_intersect_key($validated, ['alt_text' => true]),
                ...($newPath !== null
                    ? [
                        'path' => $newPath,
                        'media_type' => $validated['media']->getMimeType(),
                    ]
                    : []),
            ]);
        } catch (Throwable $exception) {
            if ($newPath !== null && ! Storage::disk('public')->delete($newPath)) {
                throw new RuntimeException(
                    'The replacement homepage hero image could not be cleaned up.',
                    previous: $exception,
                );
            }

            throw $exception;
        }

        if ($newPath !== null && ! Storage::disk('public')->delete($oldPath)) {
            throw new RuntimeException('The previous homepage hero media could not be deleted.');
        }

        return new HomepageHeroMediaResource($media->refresh());
    }

    public function destroy(HomepageHeroMedia $media): Response
    {
        if (! Storage::disk('public')->delete($media->path)) {
            throw new RuntimeException('The homepage hero media file could not be deleted.');
        }

        if (! $media->delete()) {
            throw new RuntimeException('The homepage hero media record could not be deleted.');
        }

        return response()->noContent();
    }

    private function currentMedia(): ?HomepageHeroMedia
    {
        return HomepageHeroMedia::query()
            ->where('slot', self::SLOT)
            ->first();
    }

    private function mediaResponse(): JsonResponse
    {
        $media = $this->currentMedia();

        $response = $media
            ? (new HomepageHeroMediaResource($media))->response()
            : response()->json(['data' => null]);

        return $response
            ->header('Cache-Control', 'no-store, no-cache, must-revalidate, max-age=0')
            ->header('Pragma', 'no-cache');
    }

    /**
     * @return array<int, string|Closure>
     */
    private function mediaRules(bool $required): array
    {
        return [
            $required ? 'required' : 'sometimes',
            'file',
            'max:51200',
            function (string $attribute, mixed $value, Closure $fail): void {
                if (! $value instanceof UploadedFile) {
                    return;
                }

                $mimeType = $value->getMimeType();
                if (
                    ! is_string($mimeType)
                    || (! str_starts_with($mimeType, 'image/') && ! str_starts_with($mimeType, 'video/'))
                ) {
                    $fail('The selected file must be a valid image or video.');
                }
            },
        ];
    }
}