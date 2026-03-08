<?php
include '../Login/config.php';

header('Content-Type: application/json');

$action = $_GET['action'] ?? '';

function isSessionAdmin(mysqli $conn): bool {
    // Strictly require admin-login session markers.
    return !empty($_SESSION['is_admin']) && isset($_SESSION['admin_user_id']);
}

$is_admin = isSessionAdmin($conn);

function ensureLeaderboardTable(mysqli $conn, string $table): void {
    $createTable = "CREATE TABLE IF NOT EXISTS $table (
        id INT AUTO_INCREMENT PRIMARY KEY,
        user_id INT NOT NULL,
        username VARCHAR(255) NOT NULL,
        user_id_number VARCHAR(50) NOT NULL,
        time_recorded VARCHAR(50) NOT NULL,
        level_reached INT NULL DEFAULT NULL,
        score_points INT NULL DEFAULT NULL,
        time_seconds DECIMAL(10,2) NULL DEFAULT NULL,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    )";
    $conn->query($createTable);

    $columns = [];
    $result = $conn->query("SHOW COLUMNS FROM $table");
    if ($result) {
        while ($row = $result->fetch_assoc()) {
            $columns[] = $row['Field'];
        }
    }

    if (!in_array('level_reached', $columns, true)) {
        $conn->query("ALTER TABLE $table ADD COLUMN level_reached INT NULL DEFAULT NULL AFTER time_recorded");
    }

    if (!in_array('time_seconds', $columns, true)) {
        $conn->query("ALTER TABLE $table ADD COLUMN time_seconds DECIMAL(10,2) NULL DEFAULT NULL AFTER level_reached");
        $conn->query("UPDATE $table SET time_seconds = CAST(REPLACE(time_recorded, 's', '') AS DECIMAL(10,2)) WHERE time_seconds IS NULL");
    }

    if (!in_array('score_points', $columns, true)) {
        $conn->query("ALTER TABLE $table ADD COLUMN score_points INT NULL DEFAULT NULL AFTER level_reached");
    }
}

function parseTimeSeconds(string $time): ?float {
    if (preg_match('/([0-9]+(?:\.[0-9]+)?)/', $time, $matches)) {
        return (float) $matches[1];
    }
    return null;
}

function safeTimeSeconds(array $row): float {
    if (isset($row['time_seconds']) && $row['time_seconds'] !== null && $row['time_seconds'] !== '') {
        return (float) $row['time_seconds'];
    }
    return (float) (parseTimeSeconds((string)($row['time_recorded'] ?? '0')) ?? PHP_FLOAT_MAX);
}

function isVisibleOnPublicLeaderboard(mysqli $conn, array $row): bool {
    $username = trim((string)($row['username'] ?? ''));
    if ($username === '') return false;
    static $blockedNames = null;
    if ($blockedNames === null) {
        $blockedNames = ['admin' => true];
        $adminRows = $conn->query("SELECT username FROM admin");
        if ($adminRows) {
            while ($admin = $adminRows->fetch_assoc()) {
                $key = strtolower(trim((string)($admin['username'] ?? '')));
                if ($key !== '') $blockedNames[$key] = true;
            }
        }
    }
    return !isset($blockedNames[strtolower($username)]);
}

function isBetterEntry(string $game, array $candidate, array $best): bool {
    $candidateTime = safeTimeSeconds($candidate);
    $bestTime = safeTimeSeconds($best);

    if ($candidateTime < $bestTime) return true;
    if ($candidateTime > $bestTime) return false;

    if ($game === 'platform') {
        $candidatePoints = (int)($candidate['score_points'] ?? 0);
        $bestPoints = (int)($best['score_points'] ?? 0);
        if ($candidatePoints > $bestPoints) return true;
        if ($candidatePoints < $bestPoints) return false;
    } else {
        $candidateBooks = (int)($candidate['level_reached'] ?? 0);
        $bestBooks = (int)($best['level_reached'] ?? 0);
        if ($candidateBooks > $bestBooks) return true;
        if ($candidateBooks < $bestBooks) return false;
    }

    return ((int)($candidate['id'] ?? PHP_INT_MAX)) < ((int)($best['id'] ?? PHP_INT_MAX));
}

if ($action === 'get') {
    $game = $_GET['game'] ?? 'maze';
    
    // Validate game name
    $allowed_games = ['maze', 'platform'];
    if (!in_array(strtolower($game), $allowed_games)) {
        echo json_encode(['ok' => false, 'error' => 'Invalid game']);
        exit;
    }
    
    $game = strtolower($game);
    
    $table = "leaderboard_$game";
    ensureLeaderboardTable($conn, $table);
    
    $stmt = $conn->prepare("
        SELECT
            id,
            username,
            user_id,
            user_id_number,
            COALESCE(NULLIF(user_id_number, ''), CAST(user_id AS CHAR)) AS display_id,
            time_recorded,
            level_reached,
            score_points,
            time_seconds,
            created_at
        FROM $table
        ORDER BY created_at ASC
    ");
    $stmt->execute();
    $result = $stmt->get_result();
    
    $bestByUser = [];
    while ($row = $result->fetch_assoc()) {
        if (!isVisibleOnPublicLeaderboard($conn, $row)) {
            continue;
        }
        $userKey = (string)($row['user_id'] ?? '');
        if ($userKey === '') continue;
        if (!isset($bestByUser[$userKey]) || isBetterEntry($game, $row, $bestByUser[$userKey])) {
            $bestByUser[$userKey] = $row;
        }
    }

    $leaderboard = array_values($bestByUser);
    usort($leaderboard, function (array $a, array $b) use ($game): int {
        if (isBetterEntry($game, $a, $b)) return -1;
        if (isBetterEntry($game, $b, $a)) return 1;
        return 0;
    });
    $leaderboard = array_slice($leaderboard, 0, 50);
    
    echo json_encode([
        'ok' => true,
        'leaderboard' => $leaderboard,
        'can_manage' => $is_admin
    ]);
    exit;
}

if ($action === 'add') {
    $game = $_GET['game'] ?? '';
    $time = $_POST['time'] ?? '';
    $level_reached = isset($_POST['level']) ? (int) $_POST['level'] : null;
    $score_points = isset($_POST['score_points']) ? (int) $_POST['score_points'] : null;
    $time_seconds = isset($_POST['time_seconds']) ? (float) $_POST['time_seconds'] : parseTimeSeconds($time);
    
    // Validate game name
    $allowed_games = ['maze', 'platform'];
    if (!in_array(strtolower($game), $allowed_games)) {
        echo json_encode(['ok' => false, 'error' => 'Invalid game']);
        exit;
    }
    
    $game = strtolower($game);
    
    // Get user session data
    $user_id = $_SESSION['user_id'] ?? 0;
    $username = $_SESSION['username'] ?? 'Guest';
    $user_id_number = $_SESSION['user_id_number'] ?? '';
    
    if ($user_id === 0) {
        echo json_encode(['ok' => false, 'error' => 'Not logged in']);
        exit;
    }

    if ($time === '') {
        echo json_encode(['ok' => false, 'error' => 'Missing time']);
        exit;
    }
    
    $table = "leaderboard_$game";
    ensureLeaderboardTable($conn, $table);

    $saved_id_value = $user_id_number !== '' ? $user_id_number : (string) $user_id;

    $existingStmt = $conn->prepare("SELECT id, time_recorded, level_reached, score_points, time_seconds FROM $table WHERE user_id = ?");
    $existingStmt->bind_param("i", $user_id);
    $existingStmt->execute();
    $existingResult = $existingStmt->get_result();
    $existing = null;
    if ($existingResult) {
        while ($row = $existingResult->fetch_assoc()) {
            if ($existing === null || isBetterEntry($game, $row, $existing)) {
                $existing = $row;
            }
        }
    }

    $newEntry = [
        'id' => 0,
        'time_recorded' => $time,
        'level_reached' => $level_reached,
        'score_points' => $score_points,
        'time_seconds' => $time_seconds
    ];

    if (!$existing) {
        $insertStmt = $conn->prepare("INSERT INTO $table (user_id, username, user_id_number, time_recorded, level_reached, score_points, time_seconds) VALUES (?, ?, ?, ?, ?, ?, ?)");
        $insertStmt->bind_param("isssiid", $user_id, $username, $saved_id_value, $time, $level_reached, $score_points, $time_seconds);
        if ($insertStmt->execute()) {
            echo json_encode(['ok' => true, 'recorded' => true]);
        } else {
            echo json_encode(['ok' => false, 'error' => $insertStmt->error]);
        }
        exit;
    }

    if (isBetterEntry($game, $newEntry, $existing)) {
        $updateStmt = $conn->prepare("UPDATE $table SET username = ?, user_id_number = ?, time_recorded = ?, level_reached = ?, score_points = ?, time_seconds = ?, created_at = CURRENT_TIMESTAMP WHERE id = ?");
        $updateStmt->bind_param("sssiidi", $username, $saved_id_value, $time, $level_reached, $score_points, $time_seconds, $existing['id']);
        if ($updateStmt->execute()) {
            echo json_encode(['ok' => true, 'recorded' => true, 'updated' => true]);
        } else {
            echo json_encode(['ok' => false, 'error' => $updateStmt->error]);
        }
    } else {
        echo json_encode(['ok' => true, 'recorded' => false, 'message' => 'Run not better than current best']);
    }

    $cleanupStmt = $conn->prepare("DELETE FROM $table WHERE user_id = ? AND id <> ?");
    $keepId = (int)$existing['id'];
    $cleanupStmt->bind_param("ii", $user_id, $keepId);
    $cleanupStmt->execute();
    exit;
}

if ($action === 'delete') {
    if (!$is_admin) {
        http_response_code(403);
        echo json_encode(['ok' => false, 'error' => 'Admin access required']);
        exit;
    }

    $game = $_GET['game'] ?? '';
    $entry_id = isset($_POST['id']) ? (int) $_POST['id'] : 0;

    $allowed_games = ['maze', 'platform'];
    if (!in_array(strtolower($game), $allowed_games, true)) {
        echo json_encode(['ok' => false, 'error' => 'Invalid game']);
        exit;
    }

    if ($entry_id <= 0) {
        echo json_encode(['ok' => false, 'error' => 'Invalid entry id']);
        exit;
    }

    $table = 'leaderboard_' . strtolower($game);
    ensureLeaderboardTable($conn, $table);

    $stmt = $conn->prepare("DELETE FROM $table WHERE id = ?");
    $stmt->bind_param('i', $entry_id);

    if ($stmt->execute()) {
        echo json_encode(['ok' => true, 'deleted' => $stmt->affected_rows > 0]);
    } else {
        echo json_encode(['ok' => false, 'error' => $stmt->error]);
    }
    exit;
}

echo json_encode(['ok' => false, 'error' => 'Invalid action']);
?>



