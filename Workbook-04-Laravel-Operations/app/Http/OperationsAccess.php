<?php
namespace App\Http;

use Closure;
use Illuminate\Http\Request;
use Illuminate\Support\GenericUser;

final class OperationsAccess
{
    public function handle(Request $request, Closure $next)
    {
        $expected = config('operations.token');
        if (!is_string($expected) || strlen($expected) < 24 ||
            !hash_equals($expected, $request->bearerToken() ?? '')) {
            abort(401, 'A valid operations token is required.');
        }
        $request->setUserResolver(fn () => new GenericUser(['id' => 1, 'role' => 'operator']));
        return $next($request);
    }
}
