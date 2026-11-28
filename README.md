# Cor do Solo (Munsell) v2

**App online (GitHub Pages):** https://santosjp10.github.io/munsell-soil-color/ — ative em *Settings → Pages → Deploy from branch → main / (root)*.


Aplicativo web (PWA) que estima a notação Munsell do solo a partir de uma foto que contém **solo + cartão ColorChecker**.

## 1. Publicar (necessário para usar a câmera no celular)
A câmera só funciona em **HTTPS**. Neste repositório os arquivos do app estão na raiz: basta ativar o GitHub Pages (HTTPS automático). Alternativas: Netlify Drop, Cloudflare Pages.
Para testar no computador: `python3 -m http.server 8000` (na raiz do repositório) e abrir `http://localhost:8000` (localhost conta como seguro).
No celular, abra o endereço HTTPS uma vez com internet → “Adicionar à tela inicial”. Depois funciona **offline**.
Ao atualizar arquivos, mude `CACHE` em `sw.js`.

## 2. Material de campo
- ColorChecker Classic ou Mini (24 patches). Cartão impresso em papel **não serve** sem Lab medido (use “Cartão personalizado”).
- Carta Munsell de solos (para validar).
- Luz do dia direta, solo e cartão no mesmo plano, sem sombra parcial.

## 3. Fluxo
1. Capturar (ou “Abrir foto” tirada na câmera nativa em modo manual).
2. Tocar os 4 cantos da grade do cartão (sup.esq → sup.dir → inf.dir → inf.esq). Cartão de cabeça para baixo é detectado.
3. Tocar 3–5 pontos do solo. O app usa a mediana.
4. Ler o aviso de qualidade (ΔE da 1ª opção, qualidade da calibração, concordância dos pontos).
5. Informar úmida/seca, horizonte, profundidade e, **para validação, a notação lida na carta física**. Salvar.
6. Exportar CSV (separador `;`, decimal `,`, abre direto no Excel pt-BR) ou GeoJSON (QGIS).

## 4. Protocolo sugerido de validação em campo
- n ≥ 30 amostras por classe de solo de interesse (ex.: Latossolo, Argissolo, Neossolo), cobrindo hue 10R a 10YR.
- Por amostra: 1 foto; leitura visual na carta por **2 observadores independentes**, sem ver o resultado do app; anotar úmida/seca.
- Registrar aparelho, hora, céu (sol/nublado/sombra) e ΔE de calibração.
- Painel “Validação” do app dá: % chip idêntico, % dentro de ±1 passo em matiz/valor/croma, erro médio absoluto.
- Compare também os dois observadores entre si: o app só precisa ser tão concordante com cada observador quanto eles entre si.
- Se possível, medir parte das amostras com colorímetro/espectrofotômetro como referência objetiva.
- Teste variações: sol × nublado, 2–3 aparelhos, com e sem travar exposição.

## 5. Limitações conhecidas
- Chips = Munsell Renotation (Lab D65, adaptação Bradford C→D65), **não** os pigmentos físicos da carta; diferenças de ~1–3 ΔE são esperadas.
- 359 chips: hues 10R–5Y (croma 1–8, valor 2–8) e gleis só com croma 1.
- Sem interpolação entre chips (mostra os 3 melhores). Cantos do cartão são tocados, não detectados automaticamente.
- Nome em português é aproximado (regras simples) — conferir.
- Valores do ColorChecker: conjunto X-Rite 2005 (biblioteca colour-science), adaptados para D65.
- iOS/Safari não permite travar exposição/balanço de branco.
- Testes automáticos usam fotos sintéticas: validam o código, **não** o desempenho em campo.

## 6. Pasta testes/
`gerar_base_munsell.py` (recria a base; requer `pip install colour-science`) e `teste_nucleo.js` (`node teste_nucleo.js`): CIEDE2000 × Sharma, homografia, base, simulação de câmera.
