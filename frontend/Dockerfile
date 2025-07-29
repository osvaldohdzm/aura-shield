# Multi-stage build for React frontend
FROM node:18-alpine as build

# Set working directory
WORKDIR /app

# Copy package files first for better caching
COPY package*.json ./

# Clear npm cache and install dependencies
RUN npm cache clean --force
RUN npm install --verbose

# Verify React installation
RUN npm list react react-dom @types/react @types/react-dom

# Copy TypeScript configuration
COPY tsconfig*.json ./
COPY vite.config.ts ./

# Copy source code
COPY src/ ./src/
COPY index.html ./

# Verify React is installed
RUN ls -la node_modules/react/ || echo "React not found"
RUN npm list react react-dom @types/react @types/react-dom || echo "Dependencies check"

# Build the application
RUN npm run build

# Production stage with Nginx
FROM nginx:alpine

# Copy built app from build stage
COPY --from=build /app/dist /usr/share/nginx/html

# Copy custom nginx configuration
COPY nginx.conf /etc/nginx/conf.d/default.conf

# Expose port 80
EXPOSE 80

# Health check
HEALTHCHECK --interval=30s --timeout=3s --start-period=5s --retries=3 \
  CMD curl -f http://localhost/ || exit 1

# Start nginx
CMD ["nginx", "-g", "daemon off;"]