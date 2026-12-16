<?php
namespace App\Policies;

use Illuminate\Contracts\Auth\Authenticatable;

final class StockPolicy
{
    public function reserve(Authenticatable $user): bool
    {
        return $user->role === 'operator';
    }
}
