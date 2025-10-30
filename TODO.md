# TODO: Add Review Functionality for Return Requests

## Current Issues to Fix First
- [ ] Fix 404 errors for existing routes:
  - POST /api/returns (ReturnModal.jsx)
  - GET /api/reviews/order/:orderId (OrderPage.jsx)
  - Investigate why routes are not found despite being mounted in server.js
  - Check server startup logs for errors
  - Verify route mounting order and imports

## Plan to Add Return Reviews
- [ ] Update backend/models/reviewModel.js:
  - Add 'type' field (enum: ['order', 'return'], default 'order')
  - Update unique index to allow one review per order or return request
- [ ] Update backend/controllers/reviewController.js:
  - Modify addReview to accept returnId and validate return request status ('Returned')
  - Add logic to prevent duplicate reviews for return requests
  - Update getReviewByOrderId to handle return reviews if needed
  - Add new functions for return review CRUD if separate endpoints are needed
- [ ] Update backend/routes/reviewRoute.js:
  - Add POST /return (protected) for submitting return reviews
  - Add GET /return/:returnId (public) for fetching return reviews
  - Add GET /my-return-reviews (protected) for user's return reviews
  - Add PUT /return/:reviewId (protected) for updating return reviews
  - Add DELETE /return/:reviewId (protected) for deleting return reviews
- [ ] Test the new routes:
  - Start the server and verify no syntax errors
  - Test POST /api/reviews/return
  - Test GET /api/reviews/return/:returnId
  - Ensure existing order review routes still work
- [ ] Update frontend if needed:
  - Modify components to handle return reviews (e.g., after return completion)
  - Add UI for reviewing return processes

## Followup Steps
- [ ] Run backend server and check for errors
- [ ] Test API endpoints with Postman or frontend
- [ ] Update database schema if necessary (existing reviews default to 'order')
- [ ] Document the new API endpoints
