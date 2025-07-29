# 📄 AURA SHIELD - SISTEMA DE GESTIÓN DE DOCUMENTOS

## ✅ RESUMEN DE FUNCIONALIDADES IMPLEMENTADAS

Se ha implementado un sistema completo de gestión de documentos para los perfiles de Aura Shield, permitiendo a los usuarios cargar, visualizar, editar y eliminar documentos asociados a cada perfil.

---

## 🗄️ CAMBIOS EN LA BASE DE DATOS

### **1. Nuevo Modelo ProfileDocument**
```python
class ProfileDocument(Base):
    __tablename__ = "profile_documents"

    id = Column(Integer, primary_key=True, index=True)
    profile_id = Column(Integer, ForeignKey("profiles.id", ondelete="CASCADE"), nullable=False)
    filename = Column(String(255), nullable=False)
    file_path = Column(String(500), nullable=False)
    file_size = Column(Integer)
    mime_type = Column(String(100))
    document_type = Column(String(50))
    description = Column(Text)
    tags = Column(String(500))
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    updated_at = Column(DateTime(timezone=True), server_default=func.now(), onupdate=func.now())
    
    # Relationship
    profile = relationship("Profile", back_populates="documents")
```

### **2. Relación One-to-Many**
```python
# En el modelo Profile
documents = relationship("ProfileDocument", back_populates="profile", cascade="all, delete-orphan")
```

---

## 🔄 NUEVOS ENDPOINTS DE API

### **1. Subir Documento**
```
POST /api/profiles/{profile_id}/documents/
```
- **Descripción**: Sube un nuevo documento para un perfil
- **Parámetros**: 
  - `file`: Archivo de documento (PDF, Word, Excel, etc.)
  - `document_type`: Tipo de documento (opcional)
  - `description`: Descripción opcional
  - `tags`: Etiquetas separadas por comas (opcional)
- **Respuesta**: Datos del documento subido

### **2. Obtener Documentos**
```
GET /api/profiles/{profile_id}/documents/
```
- **Descripción**: Obtiene todos los documentos de un perfil
- **Parámetros de consulta**:
  - `document_type`: Filtrar por tipo de documento (opcional)
- **Respuesta**: Lista de objetos ProfileDocument

### **3. Obtener Archivo de Documento**
```
GET /api/profiles/{profile_id}/documents/{document_id}
```
- **Descripción**: Obtiene el archivo de documento real
- **Respuesta**: Archivo de documento binario

### **4. Actualizar Documento**
```
PUT /api/profiles/{profile_id}/documents/{document_id}
```
- **Descripción**: Actualiza metadatos del documento
- **Parámetros**: 
  - `document_type`: Nuevo tipo de documento (opcional)
  - `description`: Nueva descripción (opcional)
  - `tags`: Nuevas etiquetas (opcional)
- **Respuesta**: Objeto ProfileDocument actualizado

### **5. Eliminar Documento**
```
DELETE /api/profiles/{profile_id}/documents/{document_id}
```
- **Descripción**: Elimina un documento
- **Respuesta**: 204 No Content

### **6. Obtener Tipos de Documentos**
```
GET /api/profiles/{profile_id}/documents/types/
```
- **Descripción**: Obtiene todos los tipos de documentos usados por un perfil
- **Respuesta**: Lista de tipos de documentos

---

## 📝 COMPONENTES FRONTEND

### **1. DocumentManager**
Componente principal para la gestión de documentos con las siguientes características:

- **Visualización de documentos**: Grid responsivo de documentos
- **Carga de documentos**: Diálogo para subir nuevos documentos
- **Edición de metadatos**: Actualización de descripciones, tipos y etiquetas
- **Eliminación**: Eliminación de documentos con confirmación
- **Descarga**: Descarga directa de documentos

### **2. Integración en ProfileForm**
- Nueva pestaña "Documents" en el formulario de perfil
- Gestión completa de documentos durante la edición de perfiles

### **3. Integración en ProfileDetails**
- Nueva pestaña "Documents" en la vista de detalles
- Visualización de todos los documentos del perfil

---

## 🔧 SERVICIOS Y UTILIDADES

### **1. documentService**
Servicio completo para la gestión de documentos:

```typescript
// Principales funciones
async uploadDocument(profileId, file, documentType, description, tags)
async getProfileDocuments(profileId, documentType)
getDocumentUrl(profileId, documentId)
async updateDocument(profileId, documentId, update)
async deleteDocument(profileId, documentId)
validateDocumentFile(file)
formatFileSize(bytes)
getFileTypeIcon(mimeType)
getDocumentTypeDisplayName(type)
```

### **2. Validación de Documentos**
- Verificación de tipos MIME permitidos (PDF, Word, Excel, PowerPoint, TXT, etc.)
- Validación de tamaño máximo (50MB)
- Mensajes de error descriptivos

### **3. Organización de Documentos**
- Categorización por tipos predefinidos
- Sistema de etiquetas para mejor organización
- Metadatos descriptivos

---

## 📁 ESTRUCTURA DE ARCHIVOS

### **Backend**
```
/app/uploads/documents/
  ├── profile_1_doc_[uuid].pdf
  ├── profile_1_doc_[uuid].docx
  ├── profile_2_doc_[uuid].xlsx
  └── ...
```

### **Frontend**
```
/src/
  ├── components/
  │   └── DocumentManager.tsx    # Componente principal
  ├── services/
  │   └── documentService.ts     # Servicio de documentos
  └── types/
      └── Profile.ts             # Tipos actualizados
```

---

## 🎯 CARACTERÍSTICAS DESTACADAS

### **1. Soporte Multi-formato**
- PDF: Documentos portables
- Microsoft Office: Word, Excel, PowerPoint
- Texto plano: TXT, CSV, RTF
- Otros: ZIP, JSON, XML

### **2. Categorización Flexible**
- Tipos de documentos predefinidos (Resume, Contract, ID Document, etc.)
- Sistema de etiquetas personalizable
- Descripciones detalladas

### **3. Interfaz Intuitiva**
- Carga de documentos simplificada
- Visualización de metadatos relevantes
- Iconos según tipo de documento
- Acciones rápidas (descargar, editar, eliminar)

### **4. Persistencia Completa**
- Almacenamiento en sistema de archivos
- Metadatos en base de datos
- Relaciones entre perfiles y documentos

### **5. Seguridad**
- Validación de tipos de archivo
- Límite de tamaño (50MB)
- Nombres de archivo seguros con UUID

---

## 🚀 INSTRUCCIONES DE USO

### **1. Subir Documentos**
1. Editar un perfil existente
2. Ir a la pestaña "Documents"
3. Hacer clic en "Upload Document"
4. Seleccionar archivo y completar información
5. Hacer clic en "Upload"

### **2. Categorizar Documentos**
1. Al subir o editar un documento, seleccionar un tipo de documento
2. Agregar etiquetas separadas por comas para mejor organización
3. Añadir una descripción detallada

### **3. Descargar Documentos**
1. En la galería de documentos, hacer clic en el icono de descarga
2. El documento se abrirá en una nueva pestaña o se descargará automáticamente

### **4. Eliminar Documentos**
1. En la galería, hacer clic en el icono de papelera
2. Confirmar eliminación

---

## 📊 MEJORAS FUTURAS POSIBLES

1. **Vista previa de documentos**: Integración con visor de PDF y otros formatos
2. **Búsqueda en contenido**: Indexación y búsqueda dentro del contenido de documentos
3. **Versiones de documentos**: Control de versiones para documentos actualizados
4. **Comentarios**: Sistema de comentarios para colaboración
5. **Permisos**: Control de acceso granular a documentos específicos

---

## 🎉 CONCLUSIÓN

El sistema de gestión de documentos implementado proporciona una funcionalidad completa para asociar documentos a los perfiles de Aura Shield. Los usuarios ahora pueden:

- ✅ Subir múltiples documentos por perfil
- ✅ Categorizar y etiquetar documentos
- ✅ Descargar documentos cuando sea necesario
- ✅ Gestionar todos los documentos de forma intuitiva

Esta funcionalidad mejora significativamente la experiencia del usuario y la utilidad de la aplicación para operaciones de OSINT y pentesting, permitiendo almacenar y organizar documentos relevantes para cada perfil.