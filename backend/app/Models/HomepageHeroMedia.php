<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Model;

#[Fillable(['slot', 'path', 'media_type', 'alt_text'])]
class HomepageHeroMedia extends Model
{
}