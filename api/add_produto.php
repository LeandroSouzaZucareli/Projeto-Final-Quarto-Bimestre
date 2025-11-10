<?php
header('Content-Type: application/json; charset=utf-8');
require 'config.php';
// Accept either application/json or form POST
$input = json_decode(file_get_contents('php://input'), true);
$data = $_POST + (is_array($input) ? $input : []);

$required = ['nome','preco'];
foreach ($required as $r) {
    if (empty($data[$r])) {
        http_response_code(400);
        echo json_encode(['ok'=>false,'error'=>'Campo requerido: '.$r]);
        exit;
    }
}

try {
    $sql = "INSERT INTO produtos (nome, descricao, preco, min_estoque, estoque, categoria_fk, id_funcionario)
            VALUES (:nome, :descricao, :preco, :min_estoque, :estoque, :categoria_fk, :id_funcionario)";
    $stmt = $pdo->prepare($sql);
    $stmt->execute([
        ':nome' => $data['nome'],
        ':descricao' => $data['descricao'] ?? null,
        ':preco' => $data['preco'],
        ':min_estoque' => $data['min_estoque'] ?? 0,
        ':estoque' => $data['estoque'] ?? 0,
        ':categoria_fk' => $data['categoria_fk'] ?? null,
        ':id_funcionario' => $data['id_funcionario'] ?? null,
    ]);
    echo json_encode(['ok'=>true,'id_produto'=>$pdo->lastInsertId()]);
} catch (Exception $e) {
    http_response_code(500);
    echo json_encode(['ok'=>false,'error'=>$e->getMessage()]);
}
?>