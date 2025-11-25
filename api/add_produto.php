<?php
header('Content-Type: application/json; charset=utf-8');
require 'config.php';
// Aceita form-data para upload de imagem ou JSON no body
$data = $_POST;
// Se não veio via POST (form-data), tentar decodificar JSON do body
if (empty($data)) {
    $raw = file_get_contents('php://input');
    if ($raw) {
        $json = json_decode($raw, true);
        if (json_last_error() === JSON_ERROR_NONE && is_array($json)) {
            $data = $json;
        }
    }
}
$imagemPath = null;
if (isset($_FILES['imagem-produto']) && $_FILES['imagem-produto']['error'] === UPLOAD_ERR_OK) {
    $ext = pathinfo($_FILES['imagem-produto']['name'], PATHINFO_EXTENSION);
    $nomeArquivo = uniqid('prod_') . '.' . $ext;
    $destino = '../imagens/' . $nomeArquivo;
    if (!is_dir('../imagens')) {
        mkdir('../imagens', 0777, true);
    }
    if (move_uploaded_file($_FILES['imagem-produto']['tmp_name'], $destino)) {
        $imagemPath = 'imagens/' . $nomeArquivo;
    }
}

$required = ['nome','preco'];
foreach ($required as $r) {
    if (empty($data[$r])) {
        http_response_code(400);
        echo json_encode(['ok'=>false,'error'=>'Campo requerido: '.$r]);
        exit;
    }
}

try {
    $sql = "INSERT INTO produtos (nome, descricao, preco, min_estoque, estoque, categoria_fk, id_funcionario, imagem)
            VALUES (:nome, :descricao, :preco, :min_estoque, :estoque, :categoria_fk, :id_funcionario, :imagem)";
    $stmt = $pdo->prepare($sql);
    // normalizar tipos
    $preco = is_numeric($data['preco']) ? $data['preco'] : str_replace([','], ['.'], $data['preco']);
    $min_estoque = isset($data['min_estoque']) && $data['min_estoque'] !== '' ? (int)$data['min_estoque'] : 0;
    $estoque = isset($data['estoque']) && $data['estoque'] !== '' ? (int)$data['estoque'] : 0;
    $categoria_fk = $data['categoria_fk'] ?? null;
    $id_funcionario = $data['id_funcionario'] ?? null;

    $stmt->execute([
        ':nome' => $data['nome'],
        ':descricao' => $data['descricao'] ?? null,
        ':preco' => $preco,
        ':min_estoque' => $min_estoque,
        ':estoque' => $estoque,
        ':categoria_fk' => $categoria_fk,
        ':id_funcionario' => $id_funcionario,
        ':imagem' => $imagemPath
    ]);
    echo json_encode(['ok'=>true,'id_produto'=>$pdo->lastInsertId(),'imagem'=>$imagemPath]);
} catch (Exception $e) {
    http_response_code(500);
    echo json_encode(['ok'=>false,'error'=>$e->getMessage()]);
}
?>