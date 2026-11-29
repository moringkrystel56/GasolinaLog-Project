
<?php
// GasolinaLog business rules helper
require_once __DIR__ . '/_db.php';

// Check if the meter readings are valid.
function calculate_sales(
    float $opening,
    float $closing,
    float $price,
    float $cash_remitted
): array {

    // Opening reading cannot be negative.
    if ($opening < 0) {
        json_out(['error' => 'Opening reading cannot be negative'], 422);
    }

    // Closing reading must be greater than or equal to opening.
    if ($closing < $opening) {
        json_out(['error' => 'Closing reading cannot be lower than opening reading'], 422);
    }

    // Fuel price must be greater than zero.
    if ($price <= 0) {
        json_out(['error' => 'Fuel price must be greater than zero'], 422);
    }

    // Cash remitted cannot be negative.
    if ($cash_remitted < 0) {
        json_out(['error' => 'Cash remitted cannot be negative'], 422);
    }

    // Calculate liters sold.
    $liters_sold = round($closing - $opening, 2);

    // Calculate expected sales.
    $expected_sales = round($liters_sold * $price, 2);

    // Calculate cash difference.
    $variance = round($expected_sales - $cash_remitted, 2);

    return [
        'liters_sold' => $liters_sold,
        'expected_sales' => $expected_sales,
        'cash_remitted' => round($cash_remitted, 2),
        'variance' => $variance
    ];
}

// Check whether a shift belongs to the logged-in attendant.
function check_shift_owner(int $shift_id, int $attendant_id): bool {
    $stmt = db()->prepare(
        'SELECT id FROM shifts WHERE id = ? AND attendant_id = ?'
    );

    $stmt->execute([$shift_id, $attendant_id]);

    return (bool)$stmt->fetch();
}
