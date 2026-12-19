
package store

import (
	"errors"
	"sync"
	"time"

	"github.com/harshavardhanDml/final-touch/backend/models"
)

type QueueStore struct {
	mu        sync.Mutex
	items     []models.QueueItem
	nextToken int
}

// Create a new empty queue
func NewQueueStore() *QueueStore {
	return &QueueStore{
		items:     []models.QueueItem{},
		nextToken: 1,
	}
}

// Return all queue items
func (q *QueueStore) GetQueue() []models.QueueItem {
	q.mu.Lock()
	defer q.mu.Unlock()

	items := make([]models.QueueItem, len(q.items))
	copy(items, q.items)

	return items
}

// Add a customer to the queue
func (q *QueueStore) JoinQueue(service models.Service) models.QueueItem {
	q.mu.Lock()
	defer q.mu.Unlock()

	item := models.QueueItem{
		Token:     q.nextToken,
		ServiceID: service.ID,
		Service:   service.Name,
		Duration:  service.Duration,
		Price:     service.Price,
		Status:    models.StatusWaiting,
		JoinedAt:  time.Now(),
	}

	q.items = append(q.items, item)
	q.nextToken++

	return item
}

// Start serving a customer
func (q *QueueStore) StartService(token int) (models.QueueItem, error) {
	q.mu.Lock()
	defer q.mu.Unlock()

	for _, item := range q.items {
		if item.Status == models.StatusServing {
			return models.QueueItem{},
				errors.New("another customer is already being served")
		}
	}

	for i := range q.items {
		if q.items[i].Status == models.StatusWaiting {
			if q.items[i].Token != token {
				return models.QueueItem{},
					errors.New("only the first waiting customer can be served")
			}

			q.items[i].Status = models.StatusServing
			return q.items[i], nil
		}
	}

	return models.QueueItem{},
		errors.New("no waiting customer found")
}

// Complete a customer's service
func (q *QueueStore) CompleteService(token int) (models.QueueItem, error) {
	q.mu.Lock()
	defer q.mu.Unlock()

	for i := range q.items {
		if q.items[i].Token == token {
			if q.items[i].Status != models.StatusServing {
				return models.QueueItem{},
					errors.New("customer is not currently being served")
			}

			q.items[i].Status = models.StatusCompleted
			return q.items[i], nil
		}
	}

	return models.QueueItem{},
		errors.New("customer token not found")
}

