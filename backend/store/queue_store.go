package store

import (
	"crypto/rand"
	"crypto/subtle"
	"encoding/hex"
	"errors"
	"sync"
	"time"

	"github.com/harshavardhanDml/final-touch/backend/models"
)

type QueueStore struct {
	mu          sync.Mutex
	items       []models.QueueItem
	nextToken   int
	salonStatus models.SalonStatus
}

// Create a new empty queue
func NewQueueStore() *QueueStore {
	return &QueueStore{
		items:       []models.QueueItem{},
		nextToken:   1,
		salonStatus: models.StatusOpen,
	}
}

// Get current salon status
func (q *QueueStore) GetSalonStatus() models.SalonStatus {
	q.mu.Lock()
	defer q.mu.Unlock()

	return q.salonStatus
}

// Update salon status
func (q *QueueStore) SetSalonStatus(status models.SalonStatus) error {
	if !models.IsValidSalonStatus(status) {
		return errors.New("invalid salon status")
	}

	q.mu.Lock()
	defer q.mu.Unlock()

	q.salonStatus = status

	return nil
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

func (q *QueueStore) JoinQueue(service models.Service) (models.QueueItem, error) {
	q.mu.Lock()
	defer q.mu.Unlock()

	if q.salonStatus != models.StatusOpen {
		return models.QueueItem{},
			errors.New("salon is currently " + string(q.salonStatus))
	}

	// Generate a unique cancellation key
	var key [32]byte

	if _, err := rand.Read(key[:]); err != nil {
		return models.QueueItem{},
			errors.New("unable to generate cancellation key")
	}

	item := models.QueueItem{
		Token:           q.nextToken,
		ServiceID:       service.ID,
		Service:         service.Name,
		Duration:        service.Duration,
		Price:           service.Price,
		Status:          models.StatusWaiting,
		JoinedAt:        time.Now(),
		CancellationKey: hex.EncodeToString(key[:]),
	}

	q.items = append(q.items, item)
	q.nextToken++

	return item, nil
}

// Start serving a customer
func (q *QueueStore) StartService(token int) (models.QueueItem, error) {
	q.mu.Lock()
	defer q.mu.Unlock()

	if q.salonStatus != models.StatusOpen {
		return models.QueueItem{},
			errors.New("cannot start service: salon is currently " +
				string(q.salonStatus))
	}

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

// Cancel a waiting customer's queue registration
func (q *QueueStore) CancelQueue(token int, key string) error {
	q.mu.Lock()
	defer q.mu.Unlock()

	for i := range q.items {
		if q.items[i].Token != token {
			continue
		}

		// Verify customer cancellation key
		if key == "" || subtle.ConstantTimeCompare(
			[]byte(q.items[i].CancellationKey),
			[]byte(key),
		) != 1 {
			return errors.New("invalid cancellation key")
		}

		// Only waiting customers can cancel
		if q.items[i].Status != models.StatusWaiting {
			return errors.New("only waiting customers can cancel")
		}

		// Remove customer from the queue
		q.items = append(q.items[:i], q.items[i+1:]...)

		return nil
	}

	return errors.New("customer token not found")
}
