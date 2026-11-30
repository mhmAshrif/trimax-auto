<?php

use App\Http\Controllers\Api\V1\AdminAuthController;
use App\Http\Controllers\Api\V1\AdminBrandController;
use App\Http\Controllers\Api\V1\AdminCategoryController;
use App\Http\Controllers\Api\V1\AdminCustomerEnquiryController;
use App\Http\Controllers\Api\V1\AdminProductController;
use App\Http\Controllers\Api\V1\AdminProductImageController;
use App\Http\Controllers\Api\V1\BrandController;
use App\Http\Controllers\Api\V1\CategoryController;
use App\Http\Controllers\Api\V1\CustomerEnquiryController;
use App\Http\Controllers\Api\V1\ProductController;
use Illuminate\Support\Facades\Route;

Route::prefix('v1')->group(function (): void {
    Route::get('/brands', [BrandController::class, 'index']);
    Route::get('/brands/{slug}', [BrandController::class, 'show']);
    Route::get('/categories', [CategoryController::class, 'index']);
    Route::get('/categories/{slug}', [CategoryController::class, 'show']);
    Route::post('/customer-enquiries', [CustomerEnquiryController::class, 'store']);
    Route::get('/products', [ProductController::class, 'index']);
    Route::get('/products/{slug}', [ProductController::class, 'show']);
});

Route::prefix('v1/admin')->group(function (): void {
    Route::post('/login', [AdminAuthController::class, 'login'])
        ->middleware('throttle:admin-login');

    Route::middleware(['auth:sanctum', 'admin', 'abilities:admin'])->group(function (): void {
        Route::post('/logout', [AdminAuthController::class, 'logout']);
        Route::apiResource('brands', AdminBrandController::class);
        Route::apiResource('categories', AdminCategoryController::class);
        Route::get('/customer-enquiries', [AdminCustomerEnquiryController::class, 'index']);
        Route::get('/customer-enquiries/{enquiry}', [AdminCustomerEnquiryController::class, 'show']);
        Route::patch('/customer-enquiries/{enquiry}', [AdminCustomerEnquiryController::class, 'updateStatus']);
        Route::apiResource('products', AdminProductController::class);
        Route::get('/products/{product}/images', [AdminProductImageController::class, 'index']);
        Route::post('/products/{product}/images', [AdminProductImageController::class, 'store']);
        Route::patch('/products/{product}/images/order', [AdminProductImageController::class, 'updateOrder']);
        Route::patch('/products/{product}/images/{image}/primary', [AdminProductImageController::class, 'selectPrimary']);
        Route::delete('/products/{product}/images/{image}', [AdminProductImageController::class, 'destroy']);
    });
});
