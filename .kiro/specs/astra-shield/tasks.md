# Implementation Plan (with Priorities)

- [x] **P1** - 1. Set up project structure and backend foundation


  - Create directory structure for backend with app/, uploads/, and configuration files
  - Initialize FastAPI application with basic configuration and CORS setup
  - Create requirements.txt with all necessary dependencies
  - _Requirements: 8.1, 8.4, 10.3_




- [ ] **P1** - 2. Implement database layer and models
  - [ ] 2.1 Create database configuration and connection management
    - Implement database.py with SQLAlchemy engine and session configuration
    - Set up SQLite database connection with proper file path handling


    - Create database initialization functions
    - _Requirements: 8.3, 8.5_

  - [x] 2.2 Implement Profile data model with SQLAlchemy


    - Create models.py with complete Profile model including all fields from design
    - Implement proper column types, constraints, and indexes
    - Add automatic timestamp handling for created_at and updated_at


    - _Requirements: 1.1, 1.3, 3.1, 3.2, 3.3, 3.4, 3.5_



  - [ ] 2.3 Create Pydantic schemas for API validation
    - Implement schemas.py with ProfileBase, ProfileCreate, ProfileUpdate, and Profile schemas
    - Add proper validation for email format and required fields


    - Include JSON field handling for structured data
    - _Requirements: 1.2, 1.4, 6.2, 10.2_

- [x] **P1** - 3. Implement core API endpoints


  - [ ] 3.1 Create profile CRUD operations
    - Implement POST /api/profiles/ endpoint for profile creation with validation
    - Implement GET /api/profiles/ endpoint with category filtering
    - Implement GET /api/profiles/{id} endpoint for individual profile retrieval
    - _Requirements: 1.1, 1.2, 5.1, 5.2, 5.3_

  - [ ] 3.2 Implement profile update and deletion endpoints
    - Create PUT /api/profiles/{id} endpoint for full profile updates
    - Create DELETE /api/profiles/{id} endpoint with confirmation handling
    - Implement proper error handling for non-existent profiles
    - _Requirements: 6.1, 6.2, 6.3, 7.2, 7.4_

  - [ ] 3.3 Implement category management endpoint
    - Create PATCH /api/profiles/{id}/category endpoint for category changes
    - Add validation for valid category values (Infiltered, Impostor, Archived)
    - Ensure immediate category updates with proper response
    - _Requirements: 2.1, 2.3, 5.4_

  - [ ] 3.4 Write API tests for all profile endpoints
    - Write unit tests for all API endpoints using pytest
    - Create integration tests for database operations
    - Test error handling and validation scenarios
    - _Requirements: 10.1, 10.2, 10.4, 10.5_

- [x] **P2** - 4. Implement file upload and download functionality

  - [x] 4.1 Create cookies file upload endpoint


    - Implement POST /api/profiles/{id}/upload-cookies with multipart file handling
    - Add file validation for .txt files and size limits
    - Create unique file naming system and storage in uploads directory
    - Update profile cookies_path field after successful upload
    - _Requirements: 4.1, 4.2, 4.5_

  - [x] 4.2 Create cookies file download endpoint

    - Implement GET /api/profiles/{id}/download-cookies for file serving
    - Add proper file existence checking and error handling
    - Implement secure file serving with appropriate headers
    - _Requirements: 4.3, 4.4_

- [x] **P1** - 5. Set up frontend project structure


  - Initialize React project with Vite and TypeScript template
  - Install and configure Material-UI, Axios, and other dependencies
  - Create directory structure with components/, pages/, and api/ folders
  - Set up basic routing and application shell
  - _Requirements: 9.1, 9.2_

- [x] **P1** - 6. Implement frontend API service layer


  - Create profileService.js with all API communication functions
  - Implement Axios configuration with base URL and error interceptors
  - Add functions for all CRUD operations and file upload/download
  - Implement proper error handling and response formatting
  - _Requirements: 10.1, 10.4, 9.4_

- [x] **P2** - 7. Create main layout and navigation components

  - [x] 7.1 Implement Layout component with AppBar and Drawer


    - Create Layout.jsx with Material-UI AppBar showing "Aura Shield" title
    - Implement responsive Drawer with navigation menu
    - Add category filtering options in sidebar navigation
    - _Requirements: 5.4, 9.1, 9.2_


  - [ ] 7.2 Implement navigation and filtering functionality
    - Create category filter state management
    - Implement filter functions for All, Infiltered, Impostor, and Archived profiles
    - Add visual indicators for active filter selection
    - _Requirements: 2.4, 5.4_

- [x] **P1** - 8. Implement profile display components

  - [x] 8.1 Create ProfileCard component for grid display


    - Implement ProfileCard.jsx showing full_name, main_email, and category
    - Add action buttons for View Details, Edit, Change Category, and Delete
    - Include file management buttons for cookies upload/download
    - Style with Material-UI Card components for consistent appearance
    - _Requirements: 5.1, 5.2, 5.3_

  - [x] 8.2 Create ProfileDetails modal component


    - Implement detailed view modal showing all profile information
    - Organize data in sections or tabs for better readability
    - Add proper formatting for JSON fields (financial, employment, etc.)
    - Include close and edit actions from detail view
    - _Requirements: 5.3, 3.1, 3.2, 3.3, 3.4, 3.5_

- [ ] **P1** - 9. Implement profile form components
  - [x] 9.1 Create ProfileForm component for create/edit operations


    - Implement modal form with Material-UI components
    - Organize form fields in tabs or sections (Identity, Credentials, Additional Data)
    - Add proper validation with real-time feedback
    - Handle both create and edit modes with pre-populated data
    - _Requirements: 1.1, 1.4, 6.1, 6.4, 9.3_

  - [x] 9.2 Implement form validation and submission

    - Add client-side validation for required fields and email format
    - Implement form submission with loading states and error handling
    - Add success feedback and automatic form closure
    - Handle JSON field input with proper formatting
    - _Requirements: 1.2, 1.4, 6.2, 9.3, 9.4_

  - [ ] 9.3 Write component tests for ProfileForm
    - Write unit tests for ProfileForm component using React Testing Library
    - Test form validation and submission scenarios
    - Test create and edit modes functionality
    - _Requirements: 9.3, 9.4_

- [x] **P1** - 10. Create main dashboard page



  - Implement Dashboard.jsx as the main application page
  - Create profile grid layout with responsive design
  - Integrate ProfileCard components with data from API
  - Add floating action button for "Add New Profile"
  - Implement empty state when no profiles exist

  - _Requirements: 5.1, 5.5, 9.2_



- [ ] **P2** - 11. Implement file management functionality
  - [ ] 11.1 Add file upload functionality to ProfileCard
    - Create file input component for cookies.txt upload
    - Implement upload progress indication and success feedback

    - Add file validation on frontend before upload
    - Update profile display after successful upload
    - _Requirements: 4.1, 4.2, 9.3_


  - [ ] 11.2 Add file download functionality
    - Implement download button with proper file serving
    - Add visual indication when cookies file exists vs. doesn't exist
    - Handle download errors gracefully with user feedback
    - _Requirements: 4.3, 4.4, 9.4_


- [ ] **P2** - 12. Implement category management functionality
  - Create category change dropdown/menu in ProfileCard
  - Add immediate category update with optimistic UI updates
  - Implement proper error handling and rollback on failure
  - Update category filter display after changes
  - _Requirements: 2.1, 2.3, 2.4_



- [ ] **P2** - 13. Implement profile deletion functionality
  - Add delete confirmation dialog with Material-UI components
  - Implement profile deletion with associated cookies file cleanup
  - Add optimistic UI updates with error rollback
  - Update dashboard display after successful deletion
  - _Requirements: 7.1, 7.2, 7.3, 7.4_

- [ ] **P3** - 14. Add comprehensive error handling and user feedback
  - Implement global error handling with toast notifications
  - Add loading states for all async operations
  - Create user-friendly error messages for common scenarios
  - Add form validation feedback and success confirmations
  - _Requirements: 9.3, 9.4, 10.2_

- [x] **P1** - 15. Create Docker configuration and containerization


  - [x] 15.1 Create backend Dockerfile


    - Write Dockerfile for FastAPI application with Python 3.10
    - Configure proper working directory and dependency installation
    - Set up volume mounts for uploads and database
    - Configure Uvicorn server with proper host and port settings
    - _Requirements: 8.1, 8.4_

  - [x] 15.2 Create docker-compose configuration


    - Write docker-compose.yml for backend service
    - Configure named volumes (`aura_shield_db`, `aura_shield_data`) for data persistence
    - Expose backend port (8000) to the host
    - Add documentation on how to run with `nerdctl compose up --build`
    - _Requirements: 8.2, 8.3, 8.5_

- [ ] **P3** - 16. Write comprehensive tests
  - [ ] 16.1 Create backend API tests
    - Write unit tests for all API endpoints using pytest
    - Create integration tests for database operations
    - Add tests for file upload/download functionality







    - Test error handling and validation scenarios
    - _Requirements: 10.1, 10.2, 10.4, 10.5_

  - [ ] 16.2 Create frontend component tests
    - Write unit tests for React components using Jest and React Testing Library
    - Test user interactions and form submissions
    - Add integration tests for API communication
    - Test error handling and loading states
    - _Requirements: 9.1, 9.3, 9.4_

- [ ] **P2** - 17. Final integration and deployment preparation
  - Test complete application workflow from profile creation to deletion
  - Verify file upload/download functionality works end-to-end
  - Test category filtering and profile management features
  - Ensure Docker containers start properly with nerdctl compose up
  - Create deployment documentation and usage instructions
  - _Requirements: 8.4, 8.5_