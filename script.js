document.addEventListener('DOMContentLoaded', () => {

    // Seletores dos elementos
    const pasteBox = document.getElementById('paste-box');
    const createBtn = document.getElementById('create-sticker-btn');
    const stickerContainer = document.getElementById('sticker-container');
    const tableBody = document.getElementById('table-body');
    const stickerTypeRadios = document.querySelectorAll('input[name="sticker-type"]');

    // --- NOVOS SELETORES PARA O GERENCIADOR DE PREÇOS ---
    const colKeyInput = document.getElementById('col-key');
    const colPriceInput = document.getElementById('col-price');
    const colDestInput = document.getElementById('col-dest');
    const findAndStampBtn = document.getElementById('find-and-stamp-btn');

    // Armazenamento para as tabelas de GEAP e CNEM
    let geapDataTable = []; // Guarda os dados da figurinha GEAP
    let cnemDataTable = []; // Guarda os dados da figurinha CNEM


    // 1. OUVINTE PARA CRIAR A FIGURINHA
    createBtn.addEventListener('click', () => {
        const pastedText = pasteBox.value;
        if (pastedText.trim() === '') {
            alert('Por favor, cole algum texto primeiro.');
            return;
        }

        const selectedType = document.querySelector('input[name="sticker-type"]:checked').value;

        const sticker = document.createElement('div');
        sticker.classList.add('sticker');
        sticker.dataset.text = pastedText;
        sticker.dataset.type = selectedType; // Armazena o tipo (data, geap, cnem)

        // Adiciona um div para o texto da figurinha, para que a imagem de fundo não o sobreponha
        const stickerContent = document.createElement('div');
        stickerContent.classList.add('sticker-content');
        stickerContent.textContent = `${selectedType.toUpperCase()} #${stickerContainer.children.length + 1}`;
        sticker.appendChild(stickerContent);

        stickerContainer.appendChild(sticker);
        pasteBox.value = '';

        // Se for GEAP ou CNEM, já processa e guarda os dados
        if (selectedType === 'geap') {
            geapDataTable = parseTableData(pastedText);
        } else if (selectedType === 'cnem') {
            cnemDataTable = parseTableData(pastedText);
        }
    });

    // Função auxiliar para transformar texto colado em uma matriz de dados
    function parseTableData(text) {
        const data = [];
        const lines = text.trim().split('\n');
        lines.forEach(line => {
            // Assume separador TAB, mas pode ser ajustado para ',' ou ';'
            data.push(line.split('\t').map(cell => cell.trim()));
        });
        return data;
    }


    // 2. OUVINTE PARA CLICAR NA FIGURINHA (Ativa a visualização na tabela principal)
    stickerContainer.addEventListener('click', (event) => {
        let targetSticker = event.target;

        // Se clicou no .sticker-content, pega o pai que é o .sticker
        if (targetSticker.classList.contains('sticker-content')) {
            targetSticker = targetSticker.parentNode;
        }

        if (targetSticker.classList.contains('sticker')) {
            document.querySelectorAll('.sticker.active').forEach(s => {
                s.classList.remove('active');
            });
            
            targetSticker.classList.add('active');
            const textToTable = targetSticker.dataset.text;
            populateMainTable(textToTable); // Popula a tabela principal com os dados
        }
    });

    // 3. FUNÇÃO QUE PREENCHE A TABELA PRINCIPAL
    function populateMainTable(text) {
        tableBody.innerHTML = '';
        const lines = text.trim().split('\n');

        lines.forEach(line => {
            const tr = document.createElement('tr');
            const cells = line.split('\t'); // Assume separador TAB

            cells.forEach(cellText => {
                const td = document.createElement('td');
                td.textContent = cellText;
                td.setAttribute('contenteditable', 'true');
                tr.appendChild(td);
            });
            tableBody.appendChild(tr);
        });
    }

    // ==================================================
    // =========== NOVA LÓGICA DE BUSCA E CARIMBO =======
    // ==================================================

    // 4. OUVINTE DO BOTÃO "BUSCAR E CARIMBAR PREÇO"
    findAndStampBtn.addEventListener('click', () => {
        const colKeyIndex = parseInt(colKeyInput.value) - 1;     // Coluna onde buscar o VALOR CHAVE na tabela de trabalho
        const colPriceIndex = parseInt(colPriceInput.value) - 1; // Coluna onde está o PREÇO nas tabelas GEAP/CNEM
        const colDestIndex = parseInt(colDestInput.value) - 1;   // Coluna onde CARIMBAR o preço encontrado na tabela de trabalho

        if (isNaN(colKeyIndex) || isNaN(colPriceIndex) || isNaN(colDestIndex) || 
            colKeyIndex < 0 || colPriceIndex < 0 || colDestIndex < 0) {
            alert('Por favor, insira números de coluna válidos.');
            return;
        }

        const mainTableRows = tableBody.querySelectorAll('tr');

        if (mainTableRows.length === 0) {
            alert('A Tabela de Trabalho está vazia. Ative uma figurinha de dados primeiro.');
            return;
        }

        mainTableRows.forEach(row => {
            const cells = row.querySelectorAll('td');

            if (cells[colKeyIndex] && cells[colDestIndex]) { // Apenas precisa existir a chave e o destino
                const keyToSearch = cells[colKeyIndex].textContent.trim();
                let foundPrice = null;

                // 1. Tentar buscar na tabela GEAP primeiro
                foundPrice = searchInDataTable(geapDataTable, keyToSearch, colPriceIndex);

                // 2. Se não encontrou na GEAP, tentar na CNEM
                if (foundPrice === null) {
                    foundPrice = searchInDataTable(cnemDataTable, keyToSearch, colPriceIndex);
                }

                // 3. Carimbar o resultado na coluna de destino
                if (foundPrice !== null) {
                    cells[colDestIndex].textContent = foundPrice;
                    cells[colDestIndex].style.backgroundColor = '#00ff87'; // Destaca a célula carimbada
                    setTimeout(() => cells[colDestIndex].style.backgroundColor = '#1f2a47', 1000); // Volta ao normal
                } else {
                    cells[colDestIndex].textContent = 'Não Encontrado';
                    cells[colDestIndex].style.backgroundColor = '#ff5722'; // Destaca como "Não encontrado"
                    setTimeout(() => cells[colDestIndex].style.backgroundColor = '#1f2a47', 1000);
                }
            }
        });
        alert('Busca e Carimbo concluídos!');
    });

    // Função auxiliar para buscar um valor em uma tabela de dados (matriz)
    function searchInDataTable(dataTable, key, priceColIndex) {
        if (!dataTable || dataTable.length === 0) {
            return null; // Tabela vazia ou não existe
        }

        // Assume que a chave de busca sempre estará na primeira coluna da tabela de dados (índice 0)
        const keyTableColIndex = 0; 

        for (const row of dataTable) {
            if (row[keyTableColIndex] && row[keyTableColIndex].trim().toLowerCase() === key.toLowerCase()) {
                // Se encontrou a chave, retorna o valor da coluna de preço especificada
                if (row[priceColIndex]) {
                    return row[priceColIndex];
                }
            }
        }
        return null; // Não encontrou
    }

});