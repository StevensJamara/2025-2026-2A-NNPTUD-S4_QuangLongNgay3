let allProducts = [];
let filteredProducts = [];
let currentPage = 1;
let rowsPerPage = 10;
let sortDirection = 1; // 1 = asc, -1 = desc

const API_URL = "https://api.escuelajs.co/api/v1/products";

// ----- 1. Load Data -----
async function LoadData() {
    try {
        // Fetching all products to handle client-side sorting and pagination smoothly
        let res = await fetch(API_URL);
        allProducts = await res.json();
        
        // Initial setup
        filteredProducts = [...allProducts];
        renderTable();
    } catch (error) {
        console.error("Error loading data:", error);
    }
}

// ----- 2. Render Table & Pagination -----
function renderTable() {
    let body = document.getElementById("product_table_body");
    body.innerHTML = '';

    // Calculate pagination slice
    let start = (currentPage - 1) * rowsPerPage;
    let end = start + Number(rowsPerPage);
    let paginatedData = filteredProducts.slice(start, end);

    for (const p of paginatedData) {
        // Clean up image URL (API sometimes returns array with brackets in string)
        let imgUrl = p.images && p.images.length > 0 ? p.images[0] : "https://via.placeholder.com/50";
        // Remove extra characters if API returns ["url"] string format
        imgUrl = imgUrl.replace(/[\[\]"]/g, '');

        // Description is added as a title attribute for hover effect
        let rowHtml = `
            <tr onclick="openEditModal(${p.id})" title="${p.description}">
                <td>${p.id}</td>
                <td>${p.title}</td>
                <td>$${p.price}</td>
                <td>${p.category ? p.category.name : 'N/A'}</td>
                <td><img src="${imgUrl}" class="product-img" onerror="this.src='https://via.placeholder.com/50'"></td>
            </tr>
        `;
        body.innerHTML += rowHtml;
    }
    renderPagination();
}

function renderPagination() {
    let container = document.getElementById("pagination_controls");
    container.innerHTML = '';
    
    let totalPages = Math.ceil(filteredProducts.length / rowsPerPage);

    // Previous Button
    container.innerHTML += `<li class="page-item ${currentPage === 1 ? 'disabled' : ''}">
        <a class="page-link" href="#" onclick="changePage(${currentPage - 1})">Previous</a>
    </li>`;

    // Page Numbers (Simple logic: show current, prev, next)
    for (let i = 1; i <= totalPages; i++) {
        // Show only limited pages for cleaner UI if lots of pages
        if (i === 1 || i === totalPages || (i >= currentPage - 1 && i <= currentPage + 1)) {
            let active = i === currentPage ? 'active' : '';
            container.innerHTML += `<li class="page-item ${active}">
                <a class="page-link" href="#" onclick="changePage(${i})">${i}</a>
            </li>`;
        } else if (i === currentPage - 2 || i === currentPage + 2) {
             container.innerHTML += `<li class="page-item disabled"><a class="page-link">...</a></li>`;
        }
    }

    // Next Button
    container.innerHTML += `<li class="page-item ${currentPage === totalPages ? 'disabled' : ''}">
        <a class="page-link" href="#" onclick="changePage(${currentPage + 1})">Next</a>
    </li>`;
}

function changePage(page) {
    let totalPages = Math.ceil(filteredProducts.length / rowsPerPage);
    if (page < 1 || page > totalPages) return;
    currentPage = page;
    renderTable();
}

function handlePageSize() {
    rowsPerPage = Number(document.getElementById("rows_per_page").value);
    currentPage = 1; // Reset to first page
    renderTable();
}

// ----- 3. Search (OnChanged) -----
function handleSearch() {
    let keyword = document.getElementById("search_txt").value.toLowerCase();
    
    // Filter from original allProducts
    filteredProducts = allProducts.filter(p => 
        p.title.toLowerCase().includes(keyword)
    );
    
    currentPage = 1; // Reset to first page
    renderTable();
}

// ----- 4. Sorting -----
function handleSort(column) {
    // Toggle direction
    sortDirection = sortDirection * -1;

    filteredProducts.sort((a, b) => {
        let valA = a[column];
        let valB = b[column];

        if (typeof valA === 'string') valA = valA.toLowerCase();
        if (typeof valB === 'string') valB = valB.toLowerCase();

        if (valA < valB) return -1 * sortDirection;
        if (valA > valB) return 1 * sortDirection;
        return 0;
    });

    renderTable();
}

// ----- 5. Modals & CRUD Operations -----

// Create Product
async function createProduct() {
    let title = document.getElementById("c_title").value;
    let price = document.getElementById("c_price").value;
    let description = document.getElementById("c_desc").value;
    let categoryId = document.getElementById("c_categoryId").value;
    let image = document.getElementById("c_image").value;

    let payload = {
        title: title,
        price: Number(price),
        description: description,
        categoryId: Number(categoryId),
        images: [image]
    };

    let res = await fetch(API_URL, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload)
    });

    if (res.ok) {
        alert("Product Created Successfully!");
        // Hide modal
        const modal = bootstrap.Modal.getInstance(document.getElementById('createModal'));
        modal.hide();
        // Reload data
        LoadData();
    } else {
        alert("Error creating product");
    }
}

// Open Edit Modal (View Details)
function openEditModal(id) {
    // Find item in local data to show instantly
    let product = allProducts.find(p => p.id == id);
    if (!product) return;

    document.getElementById("e_id").value = product.id;
    document.getElementById("e_title").value = product.title;
    document.getElementById("e_price").value = product.price;
    document.getElementById("e_desc").value = product.description;
    
    // Handle image preview
    let imgUrl = product.images && product.images.length > 0 ? product.images[0] : "";
    imgUrl = imgUrl.replace(/[\[\]"]/g, '');
    document.getElementById("e_img_preview").src = imgUrl;

    // Show Bootstrap Modal
    const modal = new bootstrap.Modal(document.getElementById('editModal'));
    modal.show();
}

// Update Product
async function updateProduct() {
    let id = document.getElementById("e_id").value;
    let title = document.getElementById("e_title").value;
    let price = document.getElementById("e_price").value;
    let description = document.getElementById("e_desc").value;

    let payload = {
        title: title,
        price: Number(price),
        description: description
    };

    let res = await fetch(`${API_URL}/${id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload)
    });

    if (res.ok) {
        alert("Product Updated!");
        // Hide modal (Manual close trick for BS5 vanilla if instance not stored globally)
        const modalEl = document.getElementById('editModal');
        const modal = bootstrap.Modal.getInstance(modalEl); 
        modal.hide();
        
        LoadData();
    } else {
        alert("Error updating product");
    }
}

// ----- 6. Export CSV -----
function exportToCSV() {
    if (filteredProducts.length === 0) {
        alert("No data to export");
        return;
    }

    // Add BOM (\uFEFF) so Excel opens it correctly with special characters
    let csvContent = "data:text/csv;charset=utf-8,\uFEFF";
    
    // Header
    csvContent += "ID,Title,Price,Category,Description\n";

    // Rows
    filteredProducts.forEach(p => {
        // Handle null values and escape quotes
        let title = p.title ? p.title.replace(/"/g, '""') : "";
        let desc = p.description ? p.description.replace(/"/g, '""') : "";
        let catName = p.category ? p.category.name : "N/A";

        let row = [
            p.id, 
            `"${title}"`, 
            p.price,
            `"${catName}"`,
            `"${desc}"`
        ];
        csvContent += row.join(",") + "\n";
    });

    // CORRECTION HERE: changed TXTncodURI to encodeURI
    let encodedUri = encodeURI(csvContent);
    
    let link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", "products_export.csv");
    document.body.appendChild(link); // Required for Firefox
    link.click();
    document.body.removeChild(link);
}

// Initial Load
LoadData();