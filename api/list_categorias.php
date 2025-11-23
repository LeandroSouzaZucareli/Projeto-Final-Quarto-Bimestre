<?php
header('Content-Type: application/json; charset=utf-8');
require 'config.php';
try {
    $stmt = $pdo->query('SELECT id_categoria, nome, descricao FROM categoria ORDER BY nome');
    $cats = $stmt->fetchAll();
    echo json_encode(['ok'=>true, 'categorias'=>$cats]);
} catch (Exception $e) {
    http_response_code(500);
    echo json_encode(['ok'=>false, 'error'=>$e->getMessage()]);
}
?>