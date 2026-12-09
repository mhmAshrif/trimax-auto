<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('homepage_hero_media', function (Blueprint $table): void {
            $table->string('media_type')->default('image')->after('path');
        });
    }

    public function down(): void
    {
        Schema::table('homepage_hero_media', function (Blueprint $table): void {
            $table->dropColumn('media_type');
        });
    }
};
