import { apiClient } from './client';
import { Student } from './student';

export interface Room {
  id: number;
  name: string;
  capacity?: number;
  status?: string;
  floorId: number;
}

export interface Floor {
  id: number;
  name: string;
  buildingId: number;
  rooms: Room[];
}

export interface Building {
  id: number;
  name: string;
  description?: string;
  floors: Floor[];
}

export interface Allotment {
  id: number;
  status: string;
  allotmentDate: string;
  vacatedDate: string | null;
  student: Student | null;
  room: {
    id: number;
    name: string;
    capacity: number;
    status: string;
    floor: {
      id: number;
      name: string;
      building: { id: number; name: string; description: string };
    };
  } | null;
}

// HostelController returns { message, data } → unwrap response.data.data
export const hostelApi = {
  getBuildings: async (): Promise<Building[]> => {
    const response = await apiClient.get('/hostel/building');
    return response.data.data ?? [];
  },

  getAllotments: async (): Promise<Allotment[]> => {
    const response = await apiClient.get('/hostel/allotments');
    return response.data.data ?? [];
  },

  deallocateStudent: async (studentId: number): Promise<any> => {
    const response = await apiClient.post('/student/deallocate-room', {
      studentId,
    });
    return response.data;
  },

  getAvailable: async (): Promise<Building[]> => {
    const response = await apiClient.get('/hostel/available');
    const mapRoom = (r: any): Room => ({
      id: r._id,
      name: r.name,
      capacity: r.capacity,
      status: r.status,
      floorId: r.floorId,
    });
    const mapFloor = (f: any): Floor => ({
      id: f._id,
      name: f.name,
      buildingId: f.buildingId,
      rooms: (f.rooms ?? []).map(mapRoom),
    });
    return (response.data.data ?? []).map(
      (b: any): Building => ({
        id: b._id,
        name: b.name,
        description: b.description,
        floors: (b.floors ?? []).map(mapFloor),
      }),
    );
  },

  createBuilding: async (data: any): Promise<Building> => {
    const response = await apiClient.post('/hostel/building', data);
    return response.data.data;
  },

  updateBuilding: async (id: number, data: any): Promise<Building> => {
    const response = await apiClient.put(`/hostel/building/${id}`, data);
    return response.data.data;
  },

  createFloor: async (data: any): Promise<Floor> => {
    const response = await apiClient.post('/hostel/floor', data);
    return response.data.data;
  },

  updateFloor: async (id: number, data: any): Promise<Floor> => {
    const response = await apiClient.put(`/hostel/floor/${id}`, data);
    return response.data.data;
  },

  createRoom: async (data: any): Promise<Room> => {
    const response = await apiClient.post('/hostel/room', data);
    return response.data.data;
  },

  updateRoom: async (id: number, data: any): Promise<Room> => {
    const response = await apiClient.put(`/hostel/room/${id}`, data);
    return response.data.data;
  },
  deleteRoom: async (id: number): Promise<any> => {
    const response = await apiClient.delete(`/hostel/room/${id}`);
    return response.data;
  },

  deleteFloor: async (id: number): Promise<any> => {
    const response = await apiClient.delete(`/hostel/floor/${id}`);
    return response.data;
  },

  deleteBuilding: async (id: number): Promise<any> => {
    const response = await apiClient.delete(`/hostel/building/${id}`);
    return response.data;
  },
};
