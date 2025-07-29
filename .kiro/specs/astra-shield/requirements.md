# Requirements Document

## Introduction

Aura Shield is a web application designed to manage "sock puppet" profiles used in penetration testing (pentesting) and OSINT operations. The application provides a centralized platform for storing, categorizing, and managing various identity data along with session files like cookies.txt. This MVP focuses on core functionality with a clean, modern interface and robust backend API.

## Requirements

### Requirement 1

**User Story:** As a penetration tester, I want to create and store detailed sock puppet profiles, so that I can maintain organized identity data for my testing operations.

#### Acceptance Criteria

1. WHEN a user submits a new profile form THEN the system SHALL store all identity fields including full name, email, password, phone, address, and categorization data
2. WHEN creating a profile THEN the system SHALL validate that the main email is unique and properly formatted
3. WHEN a profile is created THEN the system SHALL automatically assign timestamps for creation and last update
4. IF required fields are missing THEN the system SHALL display clear validation errors and prevent submission

### Requirement 2

**User Story:** As a security professional, I want to categorize my profiles into different groups, so that I can organize them by operational status and purpose.

#### Acceptance Criteria

1. WHEN creating or editing a profile THEN the system SHALL allow selection from predefined categories: "Infiltered", "Impostor", and "Archived"
2. WHEN viewing profiles THEN the system SHALL display the current category clearly on each profile card
3. WHEN a user changes a profile category THEN the system SHALL update the category immediately and reflect the change in the interface
4. WHEN filtering profiles THEN the system SHALL show only profiles matching the selected category

### Requirement 3

**User Story:** As an OSINT researcher, I want to store comprehensive identity data in structured formats, so that I can maintain detailed persona information.

#### Acceptance Criteria

1. WHEN storing financial data THEN the system SHALL accept JSON formatted data in a dedicated field
2. WHEN storing employment information THEN the system SHALL accept structured data including company and occupation details
3. WHEN storing physical characteristics THEN the system SHALL accept JSON data for height, weight, and other attributes
4. WHEN storing miscellaneous data THEN the system SHALL accept flexible JSON data for additional persona details
5. WHEN storing associated services THEN the system SHALL accept JSON data for multiple email accounts and service credentials

### Requirement 4

**User Story:** As a penetration tester, I want to upload and manage cookies.txt files for each profile, so that I can maintain session data for my testing activities.

#### Acceptance Criteria

1. WHEN uploading a cookies file THEN the system SHALL accept .txt files and store them with unique naming
2. WHEN a cookies file is uploaded THEN the system SHALL associate the file path with the specific profile
3. WHEN downloading cookies THEN the system SHALL serve the associated file for the requested profile
4. IF no cookies file exists for a profile THEN the system SHALL indicate this clearly in the interface
5. WHEN replacing a cookies file THEN the system SHALL overwrite the previous file and update the file path

### Requirement 5

**User Story:** As a user, I want to view all my profiles in an organized dashboard, so that I can quickly access and manage my sock puppet identities.

#### Acceptance Criteria

1. WHEN accessing the dashboard THEN the system SHALL display all profiles in a grid layout with profile cards
2. WHEN viewing a profile card THEN the system SHALL show key information: full name, main email, and category
3. WHEN clicking on a profile THEN the system SHALL display detailed information in a modal or expanded view
4. WHEN using the sidebar navigation THEN the system SHALL filter profiles by category selection
5. WHEN no profiles exist THEN the system SHALL display an appropriate empty state message

### Requirement 6

**User Story:** As a security professional, I want to edit existing profiles, so that I can update persona information as needed for ongoing operations.

#### Acceptance Criteria

1. WHEN clicking edit on a profile THEN the system SHALL open a form pre-populated with current data
2. WHEN submitting profile updates THEN the system SHALL validate all fields and save changes
3. WHEN updating a profile THEN the system SHALL update the last modified timestamp
4. IF validation fails during update THEN the system SHALL display specific error messages
5. WHEN canceling an edit THEN the system SHALL discard changes and return to the previous view

### Requirement 7

**User Story:** As a user, I want to delete profiles that are no longer needed, so that I can maintain a clean and relevant profile database.

#### Acceptance Criteria

1. WHEN clicking delete on a profile THEN the system SHALL display a confirmation dialog
2. WHEN confirming deletion THEN the system SHALL permanently remove the profile and associated cookies file
3. WHEN canceling deletion THEN the system SHALL return to the previous view without changes
4. WHEN a profile is deleted THEN the system SHALL update the dashboard view immediately
5. IF a cookies file exists during deletion THEN the system SHALL remove the file from storage

### Requirement 8

**User Story:** As a developer, I want the application to be containerized, so that it can be easily deployed and scaled using nerdctl/Docker.

#### Acceptance Criteria

1. WHEN building the application THEN the system SHALL create Docker containers for the backend service
2. WHEN using docker-compose THEN the system SHALL orchestrate all services with proper networking
3. WHEN deploying THEN the system SHALL persist data using Docker volumes
4. WHEN running nerdctl compose up THEN the system SHALL start all services and be accessible
5. WHEN containers restart THEN the system SHALL maintain all data persistence

### Requirement 9

**User Story:** As a frontend user, I want a modern and intuitive interface, so that I can efficiently manage profiles without confusion.

#### Acceptance Criteria

1. WHEN accessing the application THEN the system SHALL display a clean Material-UI based interface
2. WHEN using the application THEN the system SHALL provide responsive design for different screen sizes
3. WHEN performing actions THEN the system SHALL provide immediate visual feedback
4. WHEN errors occur THEN the system SHALL display user-friendly error messages
5. WHEN loading data THEN the system SHALL show appropriate loading indicators

### Requirement 10

**User Story:** As a backend consumer, I want a robust REST API, so that the frontend can reliably interact with profile data.

#### Acceptance Criteria

1. WHEN making API requests THEN the system SHALL respond with proper HTTP status codes
2. WHEN sending invalid data THEN the system SHALL return detailed validation error messages
3. WHEN accessing endpoints THEN the system SHALL handle CORS properly for frontend communication
4. WHEN performing CRUD operations THEN the system SHALL maintain data consistency
5. WHEN uploading files THEN the system SHALL handle multipart form data correctly

## Non-Functional Requirements (NFRs)

### NFR-1: Performance

- **1.1 API Response Time:** All GET API endpoints MUST respond in under 500ms under normal load (50 concurrent users)
- **1.2 Frontend Load Time:** The initial dashboard page SHALL load and become interactive in under 3 seconds on a standard broadband connection

### NFR-2: Usability

- **2.1 Learnability:** A new user with experience in pentesting tools SHOULD be able to create, find, and manage a profile without needing documentation
- **2.2 Feedback:** The system MUST provide immediate visual feedback for user actions (e.g., clicks, form submissions, errors)

### NFR-3: Security

- **3.1 Data in Transit:** All communication between the frontend and backend MUST be encrypted (handled by CORS in dev, HTTPS in prod)
- **3.2 Data at Rest:** Sensitive data stored in volumes MUST be protected by file system permissions. (Post-MVP: Passwords must be hashed)
- **3.3 Injection Prevention:** The application MUST be protected against common web vulnerabilities, including SQL Injection (handled by ORM) and XSS (handled by React)

### NFR-4: Deployability

- **4.1 Containerization:** The entire backend application MUST be deployable via a single `nerdctl compose up` command
- **4.2 Configuration:** The application configuration (e.g., database path) MUST be manageable via environment variables