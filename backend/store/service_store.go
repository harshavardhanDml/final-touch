
package store

import "github.com/harshavardhanDml/final-touch/backend/models"

func GetAllServices() []models.Service {
	return []models.Service{
		{ID: 1, Name: "Classic Haircut", Price: 100, Duration: 20},
		{ID: 2, Name: "Beard Trimming", Price: 60, Duration: 15},
		{ID: 3, Name: "Hair Styling", Price: 150, Duration: 25},
		{ID: 4, Name: "Haircut + Beard", Price: 150, Duration: 35},
		{ID: 5, Name: "Hair Coloring", Price: 300, Duration: 45},
		{ID: 6, Name: "Facial & Cleanup", Price: 250, Duration: 30},
	}
}

func GetServiceByID(id int) (models.Service, bool) {
	for _, service := range GetAllServices() {
		if service.ID == id {
			return service, true
		}
	}

	return models.Service{}, false
}
