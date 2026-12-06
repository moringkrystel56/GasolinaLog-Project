
<?php
require_once __DIR__ . '/_auth.php';
require_once __DIR__ . '/_rules.php';

$method = $_SERVER['REQUEST_METHOD'];

switch ($method) {

    // GET: Display meter readings.
    case 'GET':
        $user = require_login();

        $sql = "
            SELECT
                m.*,
                p.pump_name,
                p.fuel_type,
                p.price,
                s.attendant_id,
                s.expected_sales,
                s.variance,
                s.cash_remitted
            FROM meter_readings m
            JOIN pumps p ON p.id = m.pump_id
            JOIN shifts s ON s.id = m.shift_id
        ";

        if ($user['role'] === 'manager') {
            $sql .= " ORDER BY m.id DESC";
            $stmt = db()->query($sql);
        } else {
            $sql .= " WHERE s.attendant_id = ? ORDER BY m.id DESC";
            $stmt = db()->prepare($sql);
            $stmt->execute([$user['id']]);
        }

        $readings = $stmt->fetchAll();

        json_out(['readings' => $readings]);
        break;


    // POST: Save opening meter reading.
    case 'POST':
        $user = require_role(['attendant']);
        $data = json_in();

        $pump_id = (int)($data['pump_id'] ?? 0);
        $shift_id = (int)($data['shift_id'] ?? 0);
        $opening = (float)($data['opening_reading'] ?? -1);

        if ($pump_id <= 0 || $shift_id <= 0) {
            json_out([
                'error' => 'Pump ID and shift ID are required'
            ], 422);
        }

        if ($opening < 0) {
            json_out([
                'error' => 'Opening reading cannot be negative'
            ], 422);
        }

        if (!check_shift_owner($shift_id, (int)$user['id'])) {
            json_out([
                'error' => 'You can only add readings to your own shift'
            ], 403);
        }

        $stmt = db()->prepare("
            SELECT status FROM shifts WHERE id = ?
        ");
        $stmt->execute([$shift_id]);
        $shift = $stmt->fetch();

        if (!$shift || $shift['status'] !== 'pending') {
            json_out([
                'error' => 'Readings can only be added to pending shifts'
            ], 409);
        }

        $stmt = db()->prepare("
            SELECT id FROM pumps WHERE id = ?
        ");
        $stmt->execute([$pump_id]);

        if (!$stmt->fetch()) {
            json_out(['error' => 'Pump not found'], 404);
        }

        $stmt = db()->prepare("
            INSERT INTO meter_readings
            (pump_id, shift_id, opening_reading, closing_reading, liters_sold)
            VALUES (?, ?, ?, NULL, 0)
        ");

        try {
            $stmt->execute([$pump_id, $shift_id, $opening]);
        } catch (PDOException $e) {
            if ($e->getCode() === '23000') {
                json_out([
                    'error' => 'A reading for this pump and shift already exists'
                ], 409);
            }

            throw $e;
        }

        json_out([
            'message' => 'Opening meter reading saved successfully',
            'reading_id' => (int)db()->lastInsertId()
        ], 201);

        break;


    // PUT: Save closing reading and calculate shift totals.
    case 'PUT':
        $user = require_role(['attendant']);
        $data = json_in();

        $reading_id = (int)($data['id'] ?? 0);
        $closing = (float)($data['closing_reading'] ?? -1);
        $cash = (float)($data['cash_remitted'] ?? -1);
        $closing_time = trim((string)($data['closing_time'] ?? ''));

        if ($reading_id <= 0) {
            json_out([
                'error' => 'Reading ID is required'
            ], 422);
        }

        if ($closing < 0 || $cash < 0) {
            json_out([
                'error' => 'Closing reading and cash remitted cannot be negative'
            ], 422);
        }

        if (!preg_match('/^\d{2}:\d{2}:\d{2}$/', $closing_time)) {
            json_out([
                'error' => 'Closing time must use HH:MM:SS format'
            ], 422);
        }

        $stmt = db()->prepare("
            SELECT
                m.*,
                s.attendant_id,
                s.status,
                p.price
            FROM meter_readings m
            JOIN shifts s ON s.id = m.shift_id
            JOIN pumps p ON p.id = m.pump_id
            WHERE m.id = ?
        ");

        $stmt->execute([$reading_id]);
        $reading = $stmt->fetch();

        if (!$reading) {
            json_out([
                'error' => 'Meter reading not found'
            ], 404);
        }

        if ((int)$reading['attendant_id'] !== (int)$user['id']) {
            json_out([
                'error' => 'You can only update your own readings'
            ], 403);
        }

        if ($reading['status'] !== 'pending') {
            json_out([
                'error' => 'Only pending shifts can be updated'
            ], 409);
        }

        // Calculate this pump's sales.
        // Cash is supplied as the TOTAL for the entire shift.
        $pumpSales = calculate_sales(
            (float)$reading['opening_reading'],
            $closing,
            (float)$reading['price'],
            0
        );

        // Save this pump's closing reading.
        $stmt = db()->prepare("
            UPDATE meter_readings
            SET closing_reading = ?, liters_sold = ?
            WHERE id = ?
        ");

        $stmt->execute([
            $closing,
            $pumpSales['liters_sold'],
            $reading_id
        ]);

        // Calculate expected sales from ALL completed pumps
        // belonging to this shift.
        $stmt = db()->prepare("
            SELECT COALESCE(
                SUM(m.liters_sold * p.price),
                0
            ) AS total_expected_sales
            FROM meter_readings m
            JOIN pumps p ON p.id = m.pump_id
            WHERE m.shift_id = ?
              AND m.closing_reading IS NOT NULL
        ");

        $stmt->execute([$reading['shift_id']]);
        $totals = $stmt->fetch();

        $totalExpectedSales = round(
            (float)$totals['total_expected_sales'],
            2
        );

        // Compare total expected sales against total shift cash.
        $totalVariance = round(
            $totalExpectedSales - $cash,
            2
        );

        // Save the shift-level totals.
        $stmt = db()->prepare("
            UPDATE shifts
            SET
                closing_time = ?,
                cash_remitted = ?,
                expected_sales = ?,
                variance = ?
            WHERE id = ?
        ");

        $stmt->execute([
            $closing_time,
            $cash,
            $totalExpectedSales,
            $totalVariance,
            $reading['shift_id']
        ]);

        json_out([
            'message' => 'Closing reading and shift sales saved successfully',
            'sales' => [
                'liters_sold' => $pumpSales['liters_sold'],
                'expected_sales' => $totalExpectedSales,
                'cash_remitted' => round($cash, 2),
                'variance' => $totalVariance
            ]
        ]);

        break;


    default:
        json_out([
            'error' => 'Method not allowed'
        ], 405);
}
