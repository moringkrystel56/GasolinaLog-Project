
<?php
// GasolinaLog Pump Management API

require_once __DIR__ . '/_auth.php';

$method = $_SERVER['REQUEST_METHOD'];

switch ($method) {

    // GET: View all pumps (logged-in users only).
    case 'GET':
        require_login();

        $stmt = db()->query(
            'SELECT id, pump_name, fuel_type, price, status
             FROM pumps
             ORDER BY id ASC'
        );

        json_out($stmt->fetchAll());
        break;

    // POST: Add a new pump (manager only).
    case 'POST':
        require_role(['manager']);

        $data = json_in();

        $pump_name = trim((string)($data['pump_name'] ?? ''));
        $fuel_type = trim((string)($data['fuel_type'] ?? ''));
        $price = $data['price'] ?? null;
        $status = $data['status'] ?? 'available';

        if ($pump_name === '' || $fuel_type === '' || !is_numeric($price)) {
            json_out(['error' => 'Pump name, fuel type, and valid price are required'], 422);
        }

        if ((float)$price <= 0) {
            json_out(['error' => 'Fuel price must be greater than zero'], 422);
        }

        $allowed_status = ['available', 'occupied', 'maintenance'];

        if (!in_array($status, $allowed_status, true)) {
            json_out(['error' => 'Invalid pump status'], 422);
        }

        $stmt = db()->prepare(
            'INSERT INTO pumps (pump_name, fuel_type, price, status)
             VALUES (?, ?, ?, ?)'
        );

        $stmt->execute([$pump_name, $fuel_type, $price, $status]);

        json_out([
            'message' => 'Pump added successfully',
            'id' => (int)db()->lastInsertId()
        ], 201);
        break;

    // PUT: Update an existing pump (manager only).
    case 'PUT':
        require_role(['manager']);

        $id = (int)($_GET['id'] ?? 0);

        if ($id <= 0) {
            json_out(['error' => 'Valid pump ID is required'], 400);
        }

        $data = json_in();

        $pump_name = trim((string)($data['pump_name'] ?? ''));
        $fuel_type = trim((string)($data['fuel_type'] ?? ''));
        $price = $data['price'] ?? null;
        $status = $data['status'] ?? '';

        if ($pump_name === '' || $fuel_type === '' || !is_numeric($price)) {
            json_out(['error' => 'Pump name, fuel type, and valid price are required'], 422);
        }

        if ((float)$price <= 0) {
            json_out(['error' => 'Fuel price must be greater than zero'], 422);
        }

        $allowed_status = ['available', 'occupied', 'maintenance'];

        if (!in_array($status, $allowed_status, true)) {
            json_out(['error' => 'Invalid pump status'], 422);
        }

        $stmt = db()->prepare(
            'UPDATE pumps
             SET pump_name = ?, fuel_type = ?, price = ?, status = ?
             WHERE id = ?'
        );

        $stmt->execute([$pump_name, $fuel_type, $price, $status, $id]);

        if ($stmt->rowCount() === 0) {
            $check = db()->prepare('SELECT id FROM pumps WHERE id = ?');
            $check->execute([$id]);

            if (!$check->fetch()) {
                json_out(['error' => 'Pump not found'], 404);
            }
        }

        json_out(['message' => 'Pump updated successfully']);
        break;

    // DELETE: Delete a pump (manager only).
    case 'DELETE':
        require_role(['manager']);

        $id = (int)($_GET['id'] ?? 0);

        if ($id <= 0) {
            json_out(['error' => 'Valid pump ID is required'], 400);
        }

        $check = db()->prepare('SELECT id FROM pumps WHERE id = ?');
        $check->execute([$id]);

        if (!$check->fetch()) {
            json_out(['error' => 'Pump not found'], 404);
        }

        try {
            db()->prepare('DELETE FROM pumps WHERE id = ?')->execute([$id]);
        } catch (PDOException $e) {
            json_out([
                'error' => 'Cannot delete this pump because it has existing meter readings'
            ], 409);
        }

        json_out(['message' => 'Pump deleted successfully']);
        break;

    default:
        json_out(['error' => 'Method not allowed'], 405);
}
