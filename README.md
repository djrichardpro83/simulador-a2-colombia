# Simulador Examen Teórico A2 Colombia (Formato CALE 2026)

Aplicación web estática y PWA 100 % offline diseñada para preparar el examen teórico de licencia de conducción **Categoría A2 (motocicletas)** en Colombia.

## Características principales
- **100 preguntas auditadas** contra la normativa vigente en Colombia (Ley 769 de 2002, Ley 2251 de 2022, Ley 1696 de 2013, Ley 1811 de 2016, Ley 2294 de 2023 y Resolución 23385 de 2020).
- **Evaluación Dual CALE Oficial (40 preguntas / 70 minutos):**
  - 12 preguntas de **Actitudes** (mínimo 80 % para aprobar).
  - 28 preguntas de **Conocimientos** (10 Movilidad segura, 6 Normas, 6 Señalización, 6 Vehículo; mínimo 80 % independiente).
- **Modo Repaso Estricto (Dominio 2x):** las preguntas falladas solo salen de la cola al acertarlas **2 veces seguidas**.
- **Selector por módulo** y **Galería visual con 19 señales colombianas en SVG** fieles al Manual de Señalización Vial.
- **Importador de preguntas propias (JSON):** permite sumar el banco de tu CEA o PDF usando `data/plantilla_preguntas_pdf.json`.
- **PWA Instalable + Accesibilidad:** funciona sin internet al publicarse en GitHub Pages, incluye Tema Oscuro/Claro de alto contraste, ajuste tipográfico (`A-` / `A+`) y atajos de teclado.

## Publicación en GitHub Pages
1. Crea un repositorio público en GitHub (por ejemplo `simulador-a2-colombia`).
2. Sube todos los archivos de esta carpeta a la rama `main`.
3. En **Settings → Pages → Build and deployment**, elige **Deploy from a branch**, rama `main` y carpeta `/ (root)`.
4. Abre la URL generada (`https://TU-USUARIO.github.io/simulador-a2-colombia/`) en tu PC o celular y agrégala a tu pantalla de inicio.

## Pruebas locales en PC
Para evitar restricciones CORS de `file://` al cargar `data/questions.json`, ejecuta en esta carpeta:
```bash
npx serve .
```
o con Python:
```bash
python -m http.server 8080
```
