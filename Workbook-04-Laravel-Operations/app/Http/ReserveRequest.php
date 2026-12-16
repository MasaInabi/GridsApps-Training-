<?php
namespace App\Http;

use App\Policies\StockPolicy;
use Illuminate\Foundation\Http\FormRequest;

final class ReserveRequest extends FormRequest
{
    public function authorize(): bool
    {
        return $this->user() !== null && app(StockPolicy::class)->reserve($this->user());
    }

    public function rules(): array
    {
        return ['product_id' => ['required', 'integer', 'min:1'], 'quantity' => ['required', 'integer', 'min:1', 'max:10000']];
    }
}
